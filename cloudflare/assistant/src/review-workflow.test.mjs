import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTaskReview, keepIncompleteProposalPending } from "./index.js";

test("Review metadata survives edits from older clients that lack the new fields", () => {
  const prior={reviewRequired:true,reviewStatus:"pending",reviewRequestedBy:"assistant",
    reviewComment:"Carta preparada",reviewHistory:[{at:1,by:"assistant",status:"pending",note:"Carta preparada"}]};
  const next=applyTaskReview(prior,{text:"Carta revisada"},"assistant","old-client",100);
  assert.equal(next.reviewRequired,true);
  assert.equal(next.reviewStatus,"pending");
  assert.equal(next.reviewRequestedBy,"assistant");
  assert.deepEqual(next.reviewHistory,prior.reviewHistory);
});
test("Assistant cannot forge owner approval or cancel an outstanding review", () => {
  const old={reviewRequired:true,reviewStatus:"pending",reviewHistory:[]};
  const next=applyTaskReview(old,{reviewRequired:false,reviewStatus:"approved"},"assistant","assistant",10);
  assert.equal(next.reviewRequired,true);
  assert.equal(next.reviewStatus,"pending");
});
test("Assistant submits a new review, owner approves with server-authored audit history", () => {
  const first=applyTaskReview(null,{reviewRequired:true,reviewStatus:"pending",reviewComment:"Carta lista",
    reviewHistory:[{at:999,by:"forged",status:"approved"}]},"assistant","assistant",100);
  assert.equal(first.reviewStatus,"pending");
  assert.equal(first.reviewHistory.length,1);
  assert.deepEqual(first.reviewHistory[0],{at:100,by:"assistant",status:"pending",note:"Carta lista"});
  const accepted=applyTaskReview(first,{reviewRequired:true,reviewStatus:"approved",reviewComment:"Correcta"},"owner","director",200);
  assert.equal(accepted.reviewStatus,"approved");
  assert.equal(accepted.reviewRequestedBy,"assistant");
  assert.equal(accepted.reviewHistory.length,2);
  assert.deepEqual(accepted.reviewHistory[1],{at:200,by:"director",status:"approved",note:"Correcta"});
});
test("Only owner may request corrections on submitted work", () => {
  const first={reviewRequired:true,reviewStatus:"pending",reviewHistory:[],reviewRequestedBy:"assistant"};
  const assistant=applyTaskReview(first,{reviewRequired:true,reviewStatus:"changes_requested",reviewComment:"mal"},"assistant","assistant",40);
  assert.equal(assistant.reviewStatus,"pending");
  const owner=applyTaskReview(first,{reviewRequired:true,reviewStatus:"changes_requested",reviewComment:"Cambiar encabezado"},"owner","director",50);
  assert.equal(owner.reviewStatus,"changes_requested");
  const returned=applyTaskReview(owner,{reviewRequired:true,reviewStatus:"pending",reviewComment:"Corregido"},"assistant","assistant",60);
  assert.equal(returned.reviewStatus,"pending");
  assert.equal(returned.reviewHistory.length,2);
});
test("Missing date or time cannot silently approve proposed events", () => {
  const old={approvalStatus:"proposed"};
  for(const payload of [
    {approvalStatus:"scheduled",dueDate:"",dueTime:"10:00"},
    {approvalStatus:"confirmed",dueDate:"2026-12-01",dueTime:""},
    {approvalStatus:"scheduled",dueDate:"2026-12-01",dueTime:"9:00"}
  ]){
    const fixed=keepIncompleteProposalPending(old,payload);
    assert.equal(fixed.approvalStatus,"proposed");
    assert.equal(fixed.requiresApproval,true);
  }
  const valid=keepIncompleteProposalPending(old,{approvalStatus:"scheduled",dueDate:"2026-12-01",dueTime:"09:00"});
  assert.equal(valid.approvalStatus,"scheduled");
});
