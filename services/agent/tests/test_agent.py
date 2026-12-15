from fastapi.testclient import TestClient
from app.main import app,WORKFLOWS
c=TestClient(app)
def setup_function(): WORKFLOWS.clear()
def test_workflow_requires_explicit_approval():
    x=c.post('/workflows',json={'user_id':'u1','role':'CUSTOMER','intent':'summarize my order'}).json(); assert x['approval_required'] and x['state']=='RETRIEVED'
    done=c.post(f"/workflows/{x['workflow_id']}/approval",json={'approved':True,'approver_id':'reviewer'}).json(); assert done['state']=='COMPLETED' and 'No payment' in done['result']
def test_unknown_role_rejected(): assert c.post('/workflows',json={'user_id':'u','role':'ROOT','intent':'do thing'}).status_code==403
def test_decline_escalates():
    x=c.post('/workflows',json={'user_id':'u1','role':'ADMIN','intent':'review refund'}).json(); y=c.post(f"/workflows/{x['workflow_id']}/approval",json={'approved':False,'approver_id':'a'}).json(); assert y['state']=='ESCALATED'
