import {baseSpec, validateSpec, LIMITS, TEMPLATES, ValidationError} from "./domain.mjs";

// Narrow intent input: only predefined everyday objects, and a simple size request.
export function validateRequest(body) {
  if (!body || typeof body!=='object' || !Object.hasOwn(TEMPLATES,body.template) ||
      !['demo','local-ai'].includes(body.mode) || typeof body.idea!=='string' || body.idea.length>500 ||
      Object.keys(body).some(k=>!['template','mode','idea'].includes(k))) throw new ValidationError('Choose a supported desktop object and a brief of 500 characters or fewer.');
  const idea=body.idea.trim();
  const prohibited=/\b(weapon|gun|rifle|pistol|firearm|ammunition|bullet|grenade|missile|explosive|knife|blade|suppressor|trigger|receiver|drone|attack|bomb|projectile|crossbow|catapult|lockpick|bypass|conceal|medical|implant|pressure|gas|electric|mains|high.voltage|child|baby|food contact|safety.critical|load.bearing|structural|vehicle|brake|fire|heat|furnace|hazardous|poison|chemical)\b/i;
  if(prohibited.test(idea)) throw new ValidationError('This studio supports only safe, non-load-bearing desktop objects.');
  return {template:body.template,mode:body.mode,idea};
}
export function demoProposal(req){
  const spec=baseSpec(req.template);
  const triple=req.idea.match(/(?<![\w.])(-?\d+(?:\.\d+)?)\s*[x×]\s*(-?\d+(?:\.\d+)?)\s*[x×]\s*(-?\d+(?:\.\d+)?)\s*(?:mm)?\b/i);
  if(triple){[spec.width,spec.depth,spec.height]=triple.slice(1).map(Number);}
  for(const k of Object.keys(LIMITS)){
    const m=req.idea.match(new RegExp('\\b'+k+'\\s*(?:of|=|:)?\\s*(-?\\d+(?:\\.\\d+)?)(?:\\s*mm)?\\b','i'));
    if(m)spec[k]=Number(m[1]);
  }
  if(req.template==='organiser'){
    const m=req.idea.match(/\b(\d)\s+dividers?\b/i);if(m)spec.dividers=Number(m[1]);
  }
  return validateSpec(spec);
}
