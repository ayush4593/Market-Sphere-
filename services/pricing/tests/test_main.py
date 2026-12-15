from fastapi.testclient import TestClient
from app.main import app
client=TestClient(app)
def test_commission_rounding():
    r=client.post('/commission',json={'gross':'100.00','percent':'10'}); assert r.status_code==200 and r.json()['net']=='90.00'
def test_promotion_capped_at_subtotal():
    r=client.post('/promotion/preview',json={'subtotal':'20','kind':'FIXED','value':'30'}); assert r.json()['total']=='0.00'
def test_feed_normalizes_and_detects_duplicate():
    r=client.post('/feed/validate',json=[{'sku':' abC ','name':' A   product ','price':'5','stock':2},{'sku':'ABC','name':'Other','price':'6','stock':1}]); assert r.json()['accepted']==1 and len(r.json()['errors'])==1
def test_invalid_negative_price():
    assert client.post('/feed/validate',json=[{'sku':'ABC','name':'abc','price':'-1','stock':0}]).status_code==422
