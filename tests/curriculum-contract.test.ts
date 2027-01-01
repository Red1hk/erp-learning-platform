import { describe, expect, it } from 'vitest';
import { lessons, referenceActions, tracks } from '../src/content/lessons';
import { sapFunctionalIds } from '../src/content/sap-learning';
import { salesforceFunctionalIds } from '../src/content/salesforce-learning';
import { dispatch, evaluate, seedState } from '../src/lib/simulation';
import type { Action, BusinessState } from '../src/lib/contracts';

describe('Odoo module curriculum release gate', () => {
  it('has a coherent versioned curriculum with explicit scope and actionable lesson content', () => {
    expect(lessons.map(l=>l.id)).toEqual([
      'crm-opportunity','quotation','discount-approval','purchase-rfq','reservation','partial-delivery',
      'backorder','invoice-payment','independent-challenge','full-erp-capstone','contacts-related-contact','project-task-dependency','mrp-manufacture','quality-rework','maintenance-recovery','production-capstone',
    ]);
    expect(lessons.map(l=>l.section)).toEqual(['crm','sales','sales','purchase','inventory','inventory','inventory','accounting','capstone','capstone','contacts','project','manufacturing','quality','maintenance','capstone']);
    expect(Object.keys(referenceActions).sort()).toEqual(lessons.map(l=>l.id).sort());
    const previous = new Set<string>();
    for (const lesson of lessons) {
      expect(previous.has(lesson.id), 'duplicate lesson id: ' + lesson.id).toBe(false);
      expect(Number.isInteger(lesson.revision)).toBe(true);
      expect(lesson.revision).toBe(1);
      expect(lesson.title).toMatch(new RegExp('^'+String(previous.size+1).padStart(2,'0')+' · '));
      expect(lesson.platform).toBe('odoo');
      expect(lesson.productVersion).toMatch(/20\.0/);
      expect(lesson.verification).not.toBe('real-tested');
      expect(lesson.edition.trim().length).toBeGreaterThan(0);
      expect(lesson.businessContext.trim().length).toBeGreaterThan(30);
      expect(lesson.ticket.trim().length).toBeGreaterThan(15);
      expect(lesson.objective.trim().length).toBeGreaterThan(10);
      expect(lesson.criteria.length).toBeGreaterThan(0);
      expect(new Set(lesson.criteria.map(c=>c.id)).size).toBe(lesson.criteria.length);
      expect(lesson.steps?.length).toBeGreaterThanOrEqual(3);
      expect(lesson.steps?.length).toBeLessThanOrEqual(6);
      for (const step of lesson.steps ?? []) {
        expect(step.trim().length).toBeGreaterThan(10);
        expect(step.length).toBeLessThan(180);
        expect(lesson.hints.includes(step)).toBe(false);
        expect(lesson.solution.includes(step)).toBe(false);
      }
      expect(lesson.hints.length).toBeGreaterThanOrEqual(2);
      expect(lesson.solution.length).toBeGreaterThan(0);
      expect(lesson.recap.trim().length).toBeGreaterThan(0);
      expect(lesson.assumptions.length).toBeGreaterThan(0);
      expect(lesson.prerequisites.every(id=>previous.has(id)), 'missing/cyclic prerequisite: '+lesson.id).toBe(true);
      expect(lesson.sources.length).toBeGreaterThan(0);
      for (const source of lesson.sources) {
        expect(new URL(source.url).protocol).toBe('https:');
        expect(source.title.trim().length).toBeGreaterThan(0);
      }
      previous.add(lesson.id);
    }
  });

  it('maps available vendor tracks to their independent functional curricula', () => {
    expect(tracks.find(track=>track.id==='odoo')?.lessonIds).toEqual(lessons.map(l=>l.id));
    for (const id of ['sap','salesforce']) {
      const track=tracks.find(t=>t.id===id);
      expect(track?.status).toBe('available');
      expect(track?.lessonIds).toEqual(id==='sap'?[...sapFunctionalIds]:[...salesforceFunctionalIds]);
      expect(track?.productVersion).toContain('local educational simulation');
      expect(new URL(track!.officialResource.url).protocol).toBe('https:');
    }
  });

  it('challenge rejects early receipt despite an otherwise correct final invoice, and accepts split initial shipment', () => {
    const challenge = lessons.find(lesson => lesson.id === 'independent-challenge')!;
    const path = referenceActions[challenge.id]!;
    const receiptIndex = path.findIndex(action => action.type === 'replenish');
    const firstDelivery = path.findIndex(action => action.type === 'deliverStock');
    const reserve = path.findIndex(action => action.type === 'reserveStock');
    const run = (actions: Action[]) => {
      let state = seedState(challenge);
      for (const action of actions) {
        const result = dispatch(state, action, challenge);
        expect(result.ok, result.message).toBe(true);
        state = result.state;
      }
      return evaluate(state, challenge.criteria).filter(result=>!result.passed);
    };
    // Receive all stock early, reserve/ship all 24, then correctly invoice and pay.
    const early:Action[] = [...path.slice(0,reserve),path[receiptIndex]!,{type:'reserveStock'},
      {type:'deliverStock',quantity:24},...path.slice(receiptIndex+3)];
    expect(run(early).map(result=>result.id)).toEqual(['first-shipment']);
    const split:Action[] = [...path.slice(0,firstDelivery),{type:'deliverStock',quantity:4},
      {type:'deliverStock',quantity:10},...path.slice(firstDelivery+1)];
    expect(run(split)).toEqual([]);
    expect(run(path)).toEqual([]);
  });

  it('full ERP assessment rejects approval and shipment shortcuts despite otherwise settled invoice', () => {
    const capstone=lessons.find(l=>l.id==='full-erp-capstone')!;
    const path=referenceActions[capstone.id]!;
    const run=(actions:Action[])=>{
      let state=seedState(capstone);
      for(const action of actions){
        const result=dispatch(state,action,capstone);
        expect(result.ok,JSON.stringify(action)+': '+result.message).toBe(true);
        state=result.state;
      }
      return evaluate(state,capstone.criteria).filter(c=>!c.passed).map(c=>c.id);
    };
    // The engine permits direct manager confirmation; the full assessment's explicit
    // request/review workflow is a separate state-based evidence criterion.
    const request=path.findIndex(a=>a.type==='confirmQuote');
    const won=path.findIndex(a=>a.type==='markOpportunityWon');
    const bypass:Action[]=[...path.slice(0,request),{type:'role',role:'manager'},{type:'confirmQuote'},
      {type:'role',role:'salesperson'},...path.slice(won)];
    expect(run(bypass)).toEqual(['manager-review']);
    const initialReserve=path.findIndex(a=>a.type==='reserveStock');
    const buyer=path.findIndex(a=>a.type==='role'&&a.role==='buyer');
    const receipt=path.findIndex(a=>a.type==='replenish');
    const accountant=path.findIndex(a=>a.type==='role'&&a.role==='accountant');
    // A learner could purchase first and receive all 18 units before shipping.
    // That is disallowed by the case's timing criterion, even when all 30 are invoiced.
    const early:Action[]=[...path.slice(0,initialReserve), ...path.slice(buyer,receipt+1),
      {type:'reserveStock'},{type:'deliverStock',quantity:30},...path.slice(accountant)];
    expect(run(early)).toEqual(['first-shipment']);
    const firstDelivery=path.findIndex(a=>a.type==='deliverStock');
    const split:Action[]=[...path.slice(0,firstDelivery),{type:'deliverStock',quantity:5},
      {type:'deliverStock',quantity:7},...path.slice(firstDelivery+1)];
    expect(run(split)).toEqual([]);
    expect(run(path)).toEqual([]);
  });

  it('production assessment requires its requested batch and preserves the quality and maintenance release gates', () => {
    const capstone=lessons.find(l=>l.id==='production-capstone')!;
    expect(capstone.prerequisites).toEqual(['mrp-manufacture','quality-rework','maintenance-recovery']);
    const path=referenceActions[capstone.id]!;
    let state=seedState(capstone);
    let repaired=false, observedDefect=false;
    for(const action of path){
      if(action.type==='mrpRequestMaintenance'&&!repaired){
        const blocked=dispatch(state,{type:'mrpStartWork'},capstone);
        expect(blocked.ok).toBe(false);
        expect(blocked.state).toEqual(state);
      }
      if(action.type==='mrpRecordQuality'&&!action.passed&&!observedDefect){
        const blocked=dispatch(state,{type:'mrpRecordQuality',passed:true},capstone);
        expect(blocked.ok).toBe(false);
        expect(blocked.state).toEqual(state);
        observedDefect=true;
      }
      const result=dispatch(state,action,capstone);
      expect(result.ok,result.message).toBe(true);
      state=result.state;
      if(action.type==='mrpCompleteMaintenance')repaired=true;
      if(action.type==='mrpCompleteWork')expect(state.mrpFinishedStock).toBe(0);
    }
    expect(evaluate(state,capstone.criteria).every(c=>c.passed)).toBe(true);
    let wrong=seedState(capstone);
    for(const action of path){
      const adjusted=action.type==='mrpEditOrder'?{...action,quantity:3}:action;
      const result=dispatch(wrong,adjusted,capstone);
      expect(result.ok,result.message).toBe(true);
      wrong=result.state;
    }
    expect(wrong.mrpOrderStatus).toBe('done');
    expect(evaluate(wrong,capstone.criteria).filter(c=>!c.passed).map(c=>c.id)).toEqual([
      'mrp-quantity','stock-panel-use','stock-hardware-use','stock-panels','stock-hardware','stock-finished',
    ]);
  });

  for (const lesson of lessons) {
    it(lesson.id + ' is unfinished at start and its reference scenario satisfies every declared condition', () => {
      let state: BusinessState = seedState(lesson);
      const original = structuredClone(lesson.seed);
      const initial = evaluate(state, lesson.criteria);
      expect(initial.some(result=>!result.passed)).toBe(true);
      const path = referenceActions[lesson.id];
      expect(path?.length).toBeGreaterThan(0);
      for (const action of path) {
        expect(lesson.actions.includes(action.type), lesson.id+': reference action excluded from UI: '+action.type).toBe(true);
        const old = state;
        const snapshot = structuredClone(old);
        const result = dispatch(state, action, lesson);
        expect(result.ok, lesson.id+' '+JSON.stringify(action)+': '+result.message).toBe(true);
        expect(old, 'dispatch mutated old state').toEqual(snapshot);
        state = result.state;
        expect(state.delivered).toBeLessThanOrEqual(state.quantity);
        expect(state.stock).toBeGreaterThanOrEqual(0);
        expect(state.reserved).toBeGreaterThanOrEqual(0);
      }
      const final = evaluate(state, lesson.criteria);
      expect(final.filter(result=>!result.passed), JSON.stringify(final)).toEqual([]);
      expect(lesson.seed,'seed was mutated').toEqual(original);
      expect(seedState(lesson)).toEqual(original);
    });
  }
});
