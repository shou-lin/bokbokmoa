import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { AccountConflict, loadAccount, saveAccount, supabase } from './account';
import { reconcile } from './conversations';
import type { UserData } from './storage';

type Row = {payload:UserData;version:number};

export function useAccountSave(id:string|undefined, initial:UserData, initialVersion:number,
  data:UserData, setData:Dispatch<SetStateAction<UserData>>, watching:boolean) {
  const saved=useRef<Row>({payload:initial,version:initialVersion});
  const writing=useRef(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [incoming,setIncoming]=useState<Row|null>(null);

  // Only accept a newer revision. A write in flight owns its current version.
  useEffect(()=>{
    if(!id||busy||writing.current||error)return;
    const base=saved.current;
    if(incoming){
      setIncoming(null);
      if(incoming.version>base.version){
        const merged=reconcile(base.payload,data,incoming.payload);
        if(!merged){
          setError('다른 기기에서도 같은 일정이나 프로필을 수정했어요. 새로고침하면 서버 내용을 불러와요.');
          return;
        }
        saved.current=incoming;
        setData(current=>current===data?merged:reconcile(data,current,merged)??current);
        return;
      }
    }
    if(base.payload===data)return;
    writing.current=true;
    setBusy(true);
    saveAccount(id,data,base.version).then(version=>{
      saved.current={payload:data,version};
    }).catch(async e=>{
      if(!(e instanceof AccountConflict))throw e;
      const row=await loadAccount(id);
      if(!row||row.version<=base.version)throw e;
      setIncoming(row);
    }).catch(e=>setError(e.message)).finally(()=>{
      writing.current=false;
      setBusy(false);
    });
  },[id,data,busy,error,incoming,setData]);

  useEffect(()=>{
    if(!id||!supabase)return;
    let live=true,reading=false;
    async function refresh(){
      if(!id||document.hidden||reading||writing.current)return;
      reading=true;
      try{
        const row=await loadAccount(id);
        if(live&&row&&row.version>saved.current.version)setIncoming(row);
      }catch{
        // A transient read failure must not disable outgoing messages. Retry on focus.
      }finally{reading=false}
    }
    if(watching)void refresh();
    const interval=watching?window.setInterval(refresh,30000):undefined;
    window.addEventListener('focus',refresh);
    window.addEventListener('online',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{
      live=false;
      if(interval!==undefined)window.clearInterval(interval);
      window.removeEventListener('focus',refresh);
      window.removeEventListener('online',refresh);
      document.removeEventListener('visibilitychange',refresh);
    };
  },[id,watching]);

  return { busy:busy||!!id&&!error&&saved.current.payload!==data, error, retry:()=>setError('') };
}

export function useAccountLoad(id: string) {
  const [row, setRow] = useState<Awaited<ReturnType<typeof loadAccount>>>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    loadAccount(id).then((value) => {
      if (live) setRow(value);
    }).catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [id, attempt]);
  return { row, error, retry: () => { setError(''); setAttempt((n) => n + 1); } };
}
