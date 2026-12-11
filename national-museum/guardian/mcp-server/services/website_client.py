import os
from pathlib import Path
import httpx
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parents[1]/'.env')

def request(method, path, **kwargs):
    base=os.getenv('WEBSITE_API_URL','http://127.0.0.1:8002').rstrip('/')
    headers={}
    if method=='POST':
        key=os.getenv('WEBSITE_API_KEY','')
        if not key: raise PermissionError('Museum write key is not configured')
        headers['X-Museum-Key']=key
    try:
        with httpx.Client(timeout=10,follow_redirects=False,trust_env=False) as c:
            r=c.request(method,base+path,headers=headers,**kwargs)
            if r.status_code in (401,403): raise PermissionError('Museum denied access')
            r.raise_for_status()
            return r.json()
    except httpx.HTTPError as e:
        raise RuntimeError('Museum API request failed') from e
