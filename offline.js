// Keeps a full copy of the app on the device so it opens with no internet.
if('serviceWorker' in navigator){
  const first=!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{ if(first) toast('Ready to use without internet'); }).catch(()=>{ if(first) toast('Couldn\u2019t save for offline use. Open the app again while online.'); });
}
