global.fetch = async () => {
  const mode = process.env.TEST_MODE;
  if (mode === 'network') throw new Error('PRIVATE_SHOULD_NOT_APPEAR');
  if (/^\d+$/.test(mode)) return new Response('PRIVATE_SHOULD_NOT_APPEAR', {status: Number(mode)});
  if (mode === 'invalid') return new Response('PRIVATE_SHOULD_NOT_APPEAR');
  if (mode === 'null') return Response.json(null);
  if (mode === 'duplicate') return Response.json({alreadyRun:true,status:'completed'});
  if (mode === 'report') return Response.json({ok:false, report:{errors:['PRIVATE_SHOULD_NOT_APPEAR']}});
  if (mode === 'badcount') return Response.json({ok:true,report:{found:'PRIVATE_SHOULD_NOT_APPEAR',added:0,published:0,duplicates:0}});
  if (mode === 'success') return Response.json({ok:true,report:{found:4,added:1,published:1,duplicates:3,note:'PRIVATE_SHOULD_NOT_APPEAR'}});
  throw new Error('Unexpected mocked mode');
};
