#!/usr/bin/env python3
"""Local-only static server, no external packages. Python >= 3.8."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
import argparse,webbrowser
p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8765);p.add_argument('--directory',default=str(Path(__file__).resolve().parent));a=p.parse_args()
class Handler(SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin')
  self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  self.send_header('Cache-Control','no-cache')
  super().end_headers()
Handler.extensions_map.update({'.wasm':'application/wasm','.mjs':'text/javascript','.mjson':'application/json','.data':'application/octet-stream'})
url=f'http://127.0.0.1:{a.port}/';server=ThreadingHTTPServer(('127.0.0.1',a.port),partial(Handler,directory=a.directory));print('Magrit : '+url,flush=True);webbrowser.open(url)
try:server.serve_forever()
except KeyboardInterrupt:server.server_close()
