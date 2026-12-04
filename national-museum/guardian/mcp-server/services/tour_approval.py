"""Local operator approval. Approval IDs are not credentials; only the CLI approves."""
import json, sqlite3, time, sys
from contextlib import closing
from pathlib import Path
from uuid import uuid4
DB=Path(__file__).resolve().parents[1]/'tour_approvals.db'

def connect():
    c=sqlite3.connect(DB)
    c.execute('CREATE TABLE IF NOT EXISTS approvals(id TEXT PRIMARY KEY, payload TEXT, expires REAL, state TEXT)')
    return c

def payload(title, item_ids):
    return json.dumps({'title':title,'item_ids':item_ids},ensure_ascii=False,sort_keys=True)

def prepare(title,item_ids):
    i=str(uuid4())
    with closing(connect()) as c:
        c.execute('INSERT INTO approvals VALUES(?,?,?,?)',(i,payload(title,item_ids),time.time()+600,'pending'));c.commit()
    return i

def consume(i,title,item_ids):
    with closing(connect()) as c:
        r=c.execute("UPDATE approvals SET state='used' WHERE id=? AND payload=? AND state='approved' AND expires>?",(i,payload(title,item_ids),time.time())); c.commit()
        if r.rowcount!=1: raise PermissionError('Missing, expired, mismatched or already used approval')

def approve(i):
    with closing(connect()) as c:
        row=c.execute("SELECT payload FROM approvals WHERE id=? AND state='pending' AND expires>?",(i,time.time())).fetchone()
        if not row: raise SystemExit('No pending approval')
        print(repr(json.loads(row[0])))
        if input('Approve exactly this tour? Type APPROVE: ')!='APPROVE': return
        r=c.execute("UPDATE approvals SET state='approved' WHERE id=? AND state='pending' AND expires>?",(i,time.time()));c.commit()
        print('Approved' if r.rowcount==1 else 'Expired or already handled')

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('Usage: python -m services.tour_approval APPROVAL_ID')
    approve(sys.argv[1])
