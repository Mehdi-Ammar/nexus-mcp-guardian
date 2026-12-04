import json, os, secrets, sqlite3, unicodedata
from pathlib import Path
from contextlib import closing
from hmac import compare_digest
from uuid import uuid4
from fastapi import FastAPI, HTTPException, Header
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / '.env.museum')
app = FastAPI(title='Mémoires 2046 API')
DB = ROOT / 'museum_tours.db'

def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD', s.casefold()) if not unicodedata.combining(c))

def catalog():
    raw = json.loads((ROOT / 'src/data/museum.json').read_text(encoding='utf-8'))
    rooms, items = [], []
    for f in raw['floors']:
        for r in f['rooms']:
            year = r['year']
            kind = 'fiction' if r.get('fiction') else 'projection' if r.get('future') or 2027 <= year <= 2045 else 'historical'
            meta = dict(year=year, theme=r['theme'], floor=f['label'], content_type=kind)
            rooms.append({**meta, 'item_ids':[i['id'] for i in r['items']]})
            items.extend({**i, **meta} for i in r['items'])
    return rooms, items

@app.get('/api/rooms')
def list_rooms():
    return catalog()[0]

@app.get('/api/innovations')
def search(q: str = '', year: int | None = None, category: str | None = None, limit: int = 20):
    if len(q)>150 or not 1<=limit<=50 or (category and category not in {'invention','decouverte','innovation','aventure'}):
        raise HTTPException(422, 'Invalid search filters')
    words = norm(q).split()
    items = [i for i in catalog()[1] if (year is None or i['year']==year) and (not category or i['category']==category) and all(w in norm(' '.join(str(i.get(k,'')) for k in ('title','description','theme','history','context'))) for w in words)]
    return {'total':len(items),'items':[{k:i[k] for k in ('id','title','description','year','category','content_type','theme')} for i in items[:limit]]}

@app.get('/api/innovations/{item_id}')
def details(item_id: str):
    for i in catalog()[1]:
        if i['id']==item_id: return i
    raise HTTPException(404,'Exhibit not found')

class Tour(BaseModel):
    title: str = Field(min_length=1,max_length=100)
    item_ids: list[str] = Field(min_length=1,max_length=12)

@app.post('/api/tours',status_code=201)
def create_tour(tour:Tour, x_museum_key: str = Header(default='')):
    key = os.getenv('MUSEUM_WRITE_KEY','')
    if not key or not compare_digest(key,x_museum_key): raise HTTPException(403,'Write access denied')
    if len(set(tour.item_ids))!=len(tour.item_ids): raise HTTPException(422,'Duplicate exhibits')
    known = {i['id'] for i in catalog()[1]}
    if not set(tour.item_ids)<=known: raise HTTPException(422,'Unknown exhibits')
    tid = secrets.token_urlsafe(24)
    with closing(sqlite3.connect(DB)) as c:
        c.execute('CREATE TABLE IF NOT EXISTS tours (id TEXT PRIMARY KEY, payload TEXT NOT NULL)')
        c.execute('INSERT INTO tours VALUES (?,?)',(tid,tour.model_dump_json())); c.commit()
    return {'id':tid, **tour.model_dump()}

@app.get('/api/tours/{tour_id}')
def get_tour(tour_id:str):
    with closing(sqlite3.connect(DB)) as c:
        c.execute('CREATE TABLE IF NOT EXISTS tours (id TEXT PRIMARY KEY, payload TEXT NOT NULL)')
        row=c.execute('SELECT payload FROM tours WHERE id=?',(tour_id,)).fetchone()
    if not row: raise HTTPException(404,'Tour not found')
    return {'id':tour_id,**json.loads(row[0])}

if (ROOT/'dist/index.html').exists():
    app.mount('/',StaticFiles(directory=ROOT/'dist',html=True),name='museum')
