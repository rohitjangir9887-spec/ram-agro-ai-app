import React,{useState,useRef,useEffect} from 'react';
import {ChevronLeft,Zap,SwitchCamera,Image as Gallery,Focus,RotateCcw,Check,Loader2} from 'lucide-react';
import {scanPlantApi} from '../services/api';
const modes=[['disease','रोग','Disease'],['plant','पौधा','Plant'],['auto','ऑटो','Auto']];
export default function ScannerScreen({lang,initialMode,initialImage,locationName,onClose,onResult,onShowToast}){
 const t=(h,e)=>lang==='en'?e:h;
 const [manual,setManual]=useState(initialMode==='disease'||initialMode==='plant');
 const [mode,setMode]=useState(modes.some(m=>m[0]===initialMode)?initialMode:'auto'),[preview,setPreview]=useState(initialImage||''),[facing,setFacing]=useState('environment'),[ready,setReady]=useState(false),[caps,setCaps]=useState({}),[zoom,setZoom]=useState(1),[torch,setTorch]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[res,setRes]=useState('');
 const video=useRef(null),stream=useRef(null),file=useRef(null),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 useEffect(()=>{
  let active=true;setReady(false);setCaps({});setTorch(false);setZoom(1);setError('');
  if(preview)return;
  async function start(){
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable');
    let media;
    try{media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing},width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}})}
    catch(e){if(e.name!=='OverconstrainedError')throw e;media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing}})}
    if(!active){media.getTracks().forEach(x=>x.stop());return}
    stream.current=media; const track=media.getVideoTracks()[0];const c=track.getCapabilities?.()||{};setCaps(c);
    if(c.focusMode?.includes('continuous'))await track.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});
    if(active&&video.current){video.current.srcObject=media;await video.current.play().catch(()=>{});}
   }catch{if(active)setError(t('कैमरा उपलब्ध नहीं। गैलरी या कैमरा अनुमति जाँचें।','Camera unavailable. Use gallery or check permission.'))}
  }
  start();return()=>{active=false;stream.current?.getTracks().forEach(x=>x.stop());stream.current=null};
 },[facing,preview]);
 const apply=async (obj)=>{try{await stream.current?.getVideoTracks()[0]?.applyConstraints({advanced:[obj]});return true}catch{onShowToast(t('डिवाइस पर सुविधा समर्थित नहीं','Not supported on this device'));return false}};
 const doZoom=async z=>{if(!caps.zoom)return;if(await apply({zoom:z}))setZoom(z)};
 const focus=async()=>{if(caps.focusMode?.includes('single-shot'))await apply({focusMode:'single-shot'});else if(caps.focusMode?.includes('continuous'))await apply({focusMode:'continuous'});else onShowToast(t('फोन के ऑटोफोकस का उपयोग करें','Use camera autofocus'))};
 function capture(){const v=video.current;if(!ready||!v?.videoWidth)return;const canvas=document.createElement('canvas');canvas.width=v.videoWidth;canvas.height=v.videoHeight;canvas.getContext('2d').drawImage(v,0,0);setPreview(canvas.toDataURL('image/jpeg',0.95));}
 function pick(e){let f=e.target.files?.[0];if(!f)return;if(f.size>15*1024*1024){onShowToast(t('15 MB से छोटी फोटो चुनें','Choose image under 15 MB'));return}let r=new FileReader();r.onload=()=>setPreview(r.result);r.readAsDataURL(f);e.target.value=''}
 async function analyze(){if(!preview||busy)return;setBusy(true);setError('');try{const r=await scanPlantApi({imageDataUrl:preview,category:mode,lang,location:locationName});if(!r?.report)throw Error();if(alive.current)onResult({...r.report,imageUrl:preview,source:r.poweredBy,createdAt:new Date().toISOString()})}catch{if(alive.current)setError(t('AI विश्लेषण उपलब्ध नहीं। कनेक्शन और AI सर्वर जाँचें।','AI analysis unavailable. Check connection and AI backend.'))}finally{if(alive.current)setBusy(false)}}
 return <div className="premium-camera">
 <header><button className="btn-reset" onClick={onClose} aria-label="Back"><ChevronLeft/></button><span>{preview?t('फोटो जाँचें','Review photo'):t('फसल स्कैन','Crop scan')}</span><small>{res||t('कैमरा','Camera')}</small>{!preview&&caps.torch&&<button className="btn-reset" aria-label="Flash" onClick={async()=>{if(await apply({torch:!torch}))setTorch(!torch)}}><Zap fill={torch?'currentColor':'none'}/></button>}</header>
 <div className="camera-view" onClick={()=>!preview&&focus()}>{preview?<img src={preview} alt="Selected crop"/>:<video ref={video} muted autoPlay playsInline onLoadedMetadata={()=>{setReady(true);setRes(video.current.videoWidth+'×'+video.current.videoHeight)}}/>}{!preview&&ready&&<div className="camera-focus"><Focus size={48} strokeWidth={1}/></div>}{!preview&&caps.zoom&&<div className="camera-zoom" onClick={e=>e.stopPropagation()}><input aria-label="Zoom" type="range" min={caps.zoom.min} max={caps.zoom.max} step={caps.zoom.step||0.1} value={zoom} onChange={e=>doZoom(Number(e.target.value))}/><span>{zoom.toFixed(1)}×</span></div>}</div>
 <div className="camera-controls"><div className="camera-modes"><button className={'btn-reset '+(!manual?'chosen':'')} onClick={()=>{setManual(false);setMode('auto')}} disabled={busy}>{t('ऑटो','Auto')}</button><button className={'btn-reset '+(manual?'chosen':'')} onClick={()=>{setManual(true);if(mode==='auto')setMode('disease')}} disabled={busy}>{t('मैनुअल','Manual')}</button></div>{manual&&<div className="camera-modes">{modes.filter(m=>m[0]!=='auto').map(([id,h,e])=><button key={id} className={'btn-reset '+(mode===id?'chosen':'')} onClick={()=>setMode(id)} disabled={busy}>{t(h,e)}</button>)}</div>}
 {error&&<p role="alert" className="camera-error">{error}</p>}
 {preview?<div className="grid-2"><button className="ra-btn outline" onClick={()=>setPreview('')} disabled={busy}><RotateCcw size={18}/>{t('दोबारा लें','Retake')}</button><button className="ra-btn primary" onClick={analyze} disabled={busy}>{busy?<Loader2 className="spin" size={18}/>:<Check size={18}/>} {busy?t('जाँच जारी','Analyzing'):t('विश्लेषण करें','Analyze')}</button></div>:<div className="camera-actions"><button className="btn-reset" onClick={()=>file.current.click()}><Gallery size={25}/><small>{t('गैलरी','Gallery')}</small></button><button className="camera-shutter" onClick={capture} disabled={!ready} aria-label="Capture"/><button className="btn-reset" onClick={()=>setFacing(f=>f==='environment'?'user':'environment')}><SwitchCamera size={25}/><small>{t('बदलें','Switch')}</small></button></div>}
 <p>{t('अच्छी रोशनी में स्थिर, साफ़ फोटो लें','Hold steady in good light')}</p></div>
 <input type="file" accept="image/*" ref={file} onChange={pick} hidden/></div>
}
