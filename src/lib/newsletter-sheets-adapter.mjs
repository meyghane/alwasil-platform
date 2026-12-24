// Google Sheets API adapter. Caller must configure an isolated private
// workbook explicitly and ensure only one worker identity can write it.
// No authentication, external requests, or workbook access on import.
const quote=tab=>"'"+tab.replaceAll("'","''")+"'";
export function makeNewsletterSheetAdapter(client,spreadsheetId){
  if(!spreadsheetId||typeof spreadsheetId!=='string')throw new Error('isolated workbook missing');
  const values=client.spreadsheets.values;
  const allowed=new Set(['Particuliers '+String.fromCharCode(8211)+' B2C','Organismes '+String.fromCharCode(8211)+' B2B']);
  async function positions(data){
    if(!allowed.has(data.tab)||!data.key)throw new Error('invalid target');
    const response=await values.get({spreadsheetId,range:quote(data.tab)+'!A2:A',valueRenderOption:'UNFORMATTED_VALUE'});
    const hits=(response.data.values??[]).flatMap((row,i)=>row[0]===data.key?[i+2]:[]);
    if(hits.length>1)throw new Error('duplicate backup ID requires repair');
    return hits;
  }
  return {
    async upsert(data){
      if(data.operation!=='upsert'||data.cells?.length!==9||data.cells[0]!==data.key)throw new Error('invalid upsert');
      const [at]=await positions(data);
      if(at)await values.update({spreadsheetId,range:quote(data.tab)+'!A'+at+':I'+at,valueInputOption:'RAW',requestBody:{values:[data.cells]}});
      else await values.append({spreadsheetId,range:quote(data.tab)+'!A:I',valueInputOption:'RAW',insertDataOption:'INSERT_ROWS',requestBody:{values:[data.cells]}});
      const [check]=await positions(data);
      if(!check)throw new Error('backup readback missing');
      const result=await values.get({spreadsheetId,range:quote(data.tab)+'!A'+check+':I'+check,valueRenderOption:'UNFORMATTED_VALUE'});
      const row=result.data.values?.[0]??[];
      if(data.cells.some((cell,i)=>String(row[i]??'')!==String(cell)))throw new Error('backup readback differs');
    },
    async remove(data){
      if(data.operation!=='delete')throw new Error('invalid deletion');
      const [at]=await positions(data);
      if(at)await values.clear({spreadsheetId,range:quote(data.tab)+'!A'+at+':I'+at,requestBody:{}});
      if((await positions(data)).length)throw new Error('backup deletion not verified');
    }
  };
}
