"""Bounded deterministic agent workflow. Tools are allowlisted read-only; writes require human approval."""
from enum import Enum
from uuid import uuid4
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
app=FastAPI(title="MarketSphere Agent Orchestrator",version="1.0.0")
class State(str,Enum): RECEIVED="RECEIVED"; AUTHORIZED="AUTHORIZED"; RETRIEVED="RETRIEVED"; PROPOSED="PROPOSED"; APPROVED="APPROVED"; COMPLETED="COMPLETED"; ESCALATED="ESCALATED"
class Request(BaseModel): user_id:str=Field(min_length=1); role:str; intent:str=Field(min_length=3,max_length=500); request_id:str|None=None
class Approval(BaseModel): approved:bool; approver_id:str=Field(min_length=1)
WORKFLOWS={}
@app.get('/health')
def health(): return {'status':'ok','service':'agent-orchestrator'}
@app.post('/workflows')
def start(x:Request):
    if x.role not in {'CUSTOMER','SELLER','WAREHOUSE','SUPPORT','ADMIN'}: raise HTTPException(403,'Role not allowed')
    wid=x.request_id or str(uuid4())
    if wid in WORKFLOWS: return WORKFLOWS[wid]
    # bounded plan: only explain/read workflow; no SQL, shell, arbitrary URL or payment tools.
    record={'workflow_id':wid,'state':State.RETRIEVED,'steps':['authorize_user','retrieve_role_scoped_context','draft_recommendation','await_human_approval_if_action'],'tool_allowlist':['read_own_order_summary','read_public_catalog'],'iteration_count':1,'max_iterations':3,'proposal':'Review the requested marketplace task and confirm details in the normal UI.','approval_required':True,'result':None}
    WORKFLOWS[wid]=record; return record
@app.post('/workflows/{wid}/approval')
def approve(wid:str,x:Approval):
    w=WORKFLOWS.get(wid)
    if not w: raise HTTPException(404,'Workflow not found')
    if w['state']==State.COMPLETED: return w
    if not x.approved: w['state']=State.ESCALATED; w['result']='Human reviewer declined the proposal.'; return w
    w['state']=State.COMPLETED; w['result']='Approval recorded. No payment, refund, order or inventory mutation was performed by this demo agent.'; w['approved_by']=x.approver_id; return w
