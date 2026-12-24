import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeNewsletterSheetAdapter} from '../src/lib/newsletter-sheets-adapter.mjs';
test('Sheets backup uses RAW exact ID, retries update not append, verifies deletion',async()=>{
  const rows:string[][]=[['ID','Email']];let appended=0,updated=0;
  const client={spreadsheets:{values:{
    get:async({range}:any)=>({data:{values:range.endsWith('A2:A')?rows.slice(1).map(row=>[row[0]]):[rows[Number(range.match(/!A(\d+)/)[1])-1]]}}),
    append:async({requestBody,valueInputOption}:any)=>{assert.equal(valueInputOption,'RAW');rows.push([...requestBody.values[0]]);appended++;},
    update:async({range,requestBody,valueInputOption}:any)=>{assert.equal(valueInputOption,'RAW');rows[Number(range.match(/!A(\d+)/)[1])-1]=[...requestBody.values[0]];updated++;},
    clear:async({range}:any)=>{rows[Number(range.match(/!A(\d+)/)[1])-1]=[];}
  }}};
  const adapter=makeNewsletterSheetAdapter(client,'fake-workbook');
  const data={operation:'upsert',key:'abc',tab:'Particuliers '+String.fromCharCode(8211)+' B2C',cells:['abc','synthetic@example.invalid','active','','','','version','public-footer','timestamp']};
  await adapter.upsert(data);await adapter.upsert(data);
  assert.equal(appended,1);assert.equal(updated,1);
  await adapter.remove({...data,operation:'delete'});
  assert.equal(rows.filter(r=>r[0]==='abc').length,0);
});
