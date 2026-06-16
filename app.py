import os
import time
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
cache = {
    "data": None,
    "last_updated": 0,
    "ttl": 600  # 10 minutes cache TTL
}

class ReleaseNotesHTMLParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.current_tag = None
        self.current_type = None
        self.current_content = []
        self.updates = []
        
    def handle_starttag(self, tag, attrs):
        self.current_tag = tag
        if tag == 'h3':
            self.save_current_update()
            self.current_type = ''
            self.current_content = []
        elif self.current_type is not None:
            attr_str = "".join([f' {k}="{v}"' for k, v in attrs])
            self.current_content.append(f"<{tag}{attr_str}>")
            
    def handle_endtag(self, tag):
        if tag == 'h3':
            pass
        elif self.current_type is not None:
            self.current_content.append(f"</{tag}>")
        self.current_tag = None
        
    def handle_data(self, data):
        if self.current_tag == 'h3':
            self.current_type += data
        elif self.current_type is not None:
            self.current_content.append(data)
            
    def save_current_update(self):
        if self.current_type is not None:
            content_html = "".join(self.current_content).strip()
            self.updates.append({
                'type': self.current_type.strip() or 'Update',
                'description': content_html
            })
            self.current_type = None
            self.current_content = []

    def get_updates(self):
        self.save_current_update()
        return [u for u in self.updates if u['type'] or u['description']]


def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    )
    
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    
    parsed_entries = []
    
    for entry in root.findall('atom:entry', namespaces):
        title = entry.find('atom:title', namespaces)
        updated = entry.find('atom:updated', namespaces)
        content = entry.find('atom:content', namespaces)
        
        entry_title = title.text if title is not None else 'Unknown Date'
        entry_updated = updated.text if updated is not None else ''
        raw_content = content.text if content is not None else ''
        
        # Parse the HTML content to extract individual updates
        parser = ReleaseNotesHTMLParser()
        parser.feed(raw_content)
        updates = parser.get_updates()
        
        parsed_entries.append({
            'date': entry_title,
            'updated': entry_updated,
            'updates': updates
        })
        
    return parsed_entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = time.time()
    
    if force_refresh or cache["data"] is None or (now - cache["last_updated"] > cache["ttl"]):
        try:
            releases = fetch_and_parse_feed()
            cache["data"] = releases
            cache["last_updated"] = now
            return jsonify({
                "status": "success",
                "source": "network",
                "releases": releases
            })
        except Exception as e:
            # Fall back to cache if available on error
            if cache["data"] is not None:
                return jsonify({
                    "status": "warning",
                    "message": f"Failed to fetch updates from Google. Showing cached data. Error: {str(e)}",
                    "source": "cache",
                    "releases": cache["data"]
                })
            return jsonify({
                "status": "error",
                "message": f"Failed to fetch and parse release notes: {str(e)}"
            }), 500
    else:
        return jsonify({
            "status": "success",
            "source": "cache",
            "releases": cache["data"]
        })

if __name__ == '__main__':
    # Use environment port or default to 5050
    port = int(os.environ.get("PORT", 5050))
    app.run(host='0.0.0.0', port=port, debug=True)
