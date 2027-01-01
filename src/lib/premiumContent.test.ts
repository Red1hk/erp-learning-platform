import {describe,it,expect} from 'vitest'
import {parsePremiumLesson,gradePractice,initialPractice,contactAccessHref,validPractice,type PremiumCatalogEntry,type PremiumPractice} from './premiumContent'
const t={en:'Example',fr:'Exemple'}
const entry:PremiumCatalogEntry={id:'odoo-example',vendor:'odoo',kind:'advanced',title:t,summary:t,durationMinutes:8}
const practice:PremiumPractice={title:t,description:t,outcome:t,fields:[{id:'a',label:t,type:'toggle',initial:false,expected:true,hint:t},{id:'b',label:t,type:'select',initial:'x',expected:'y',options:[{value:'x',label:t},{value:'y',label:t}],hint:t}]}
const doc={...entry,scenario:t,prerequisites:[t],steps:[{title:t,action:t,why:t,expected:t,check:t},{title:t,action:t,why:t,expected:t,check:t}],troubleshooting:[{question:t,answer:t}],sources:[{title:'Example',url:'https://example.com/',scope:t}],practice}
describe('premium schema and configuration practice',()=>{
 it('requires the requested identity, bilingual steps and live practice',()=>{expect(parsePremiumLesson(doc,entry)).not.toBeNull();for(const bad of [{...doc,id:'odoo-other'},{...doc,scenario:{en:'Only English'}},{...doc,practice:undefined},{...doc,sources:[{title:'Bad',url:'javascript:alert(1)',scope:t}]},{...doc,steps:[]}])expect(parsePremiumLesson(bad,entry)).toBeNull()})
 it('validates safe field keys, types and select choices',()=>{expect(validPractice(practice)).toBe(true);for(const f of [{...practice.fields[0],id:'constructor'},{...practice.fields[0],expected:'true'},{...practice.fields[1],expected:'z'}])expect(validPractice({...practice,fields:[f,practice.fields[0]]})).toBe(false)})
 it('grades saved field values, not arbitrary user input',()=>{expect(gradePractice(practice,initialPractice(practice)).map(x=>x.passed)).toEqual([false,false]);expect(gradePractice(practice,{a:true,b:'y'}).every(x=>x.passed)).toBe(true);expect(gradePractice(practice,{a:'true',b:'y'}).map(x=>x.passed)).toEqual([false,true])})
 it('constructs only user-initiated email drafts and properly escapes account metadata',()=>{const url=contactAccessHref('support@example.com','en',{email:'a+b@example.com',uid:'123'});expect(url).toContain('mailto:support@example.com?');expect(decodeURIComponent(url)).toContain('a+b@example.com');expect(decodeURIComponent(url)).toContain('Account ID: 123')})
})
