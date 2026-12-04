"""Isolated tests with a minimal fixture matching the inspected museum schema."""
import importlib.util, json, os, sys, tempfile, unittest
from pathlib import Path
from fastapi.testclient import TestClient
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('museum_api',ROOT/'national-museum/museum_api.py'); api=importlib.util.module_from_spec(spec);spec.loader.exec_module(api)
sys.path.insert(0,str(ROOT/'guardian/mcp-server'))
from services import tour_approval as approval
class Integration(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)
        d=Path(self.tmp.name); api.ROOT=d;api.DB=d/'tours.db';approval.DB=d/'approvals.db';(d/'src/data').mkdir(parents=True)
        item={'id':'2041-invention','title':'Habitat lunaire','description':'Test fixture','category':'invention'}
        (d/'src/data/museum.json').write_text(json.dumps({'floors':[{'label':'2041–2045','rooms':[{'year':2041,'theme':'Habitat lunaire','future':True,'items':[item]}]}]}),encoding='utf-8')
        os.environ['MUSEUM_WRITE_KEY']='test-only';self.client=TestClient(api.app)
    def test_catalog(self):
        self.assertEqual(self.client.get('/api/rooms').json()[0]['year'],2041)
        result=self.client.get('/api/innovations',params={'q':'lunaire'}).json();self.assertEqual(result['total'],1)
        self.assertEqual(self.client.get('/api/innovations/2041-invention').json()['content_type'],'projection')
        self.assertEqual(self.client.get('/api/innovations/missing').status_code,404)
    def test_tour(self):
        body={'title':'Demo','item_ids':['2041-invention']};self.assertEqual(self.client.post('/api/tours',json=body).status_code,403)
        r=self.client.post('/api/tours',json=body,headers={'X-Museum-Key':'test-only'});self.assertEqual(r.status_code,201)
        self.assertEqual(self.client.get('/api/tours/'+r.json()['id']).json()['item_ids'],body['item_ids'])
        self.assertEqual(self.client.post('/api/tours',json={'title':'Demo','item_ids':['missing']},headers={'X-Museum-Key':'test-only'}).status_code,422)
    def test_approval(self):
        from contextlib import closing
        i=approval.prepare('Demo',['2041-invention'])
        with self.assertRaises(PermissionError):approval.consume(i,'Demo',['2041-invention'])
        with closing(approval.connect()) as c:c.execute("UPDATE approvals SET state='approved' WHERE id=?",(i,));c.commit()
        with self.assertRaises(PermissionError):approval.consume(i,'Changed',['2041-invention'])
        approval.consume(i,'Demo',['2041-invention'])
        with self.assertRaises(PermissionError):approval.consume(i,'Demo',['2041-invention'])
if __name__=='__main__':unittest.main()
