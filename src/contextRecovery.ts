import {campaignNames,type Campaign} from './campaigns'
import {checkpoint,type CampaignRecord} from './save'
import './contextRecovery.css'

type ReadSlot=(region:Campaign,unified:boolean)=>Promise<CampaignRecord|undefined>

// Use the same precedence as the map. A loss can interrupt combat at any
// instant, so only describe a checkpoint actually readable from storage.
export async function recoveryMessage(region:Campaign,preview:boolean,
 read:ReadSlot=(id,unified)=>checkpoint(undefined,id,unified)){
 if(preview)return 'Đây là lượt chơi thử. Tải lại để chơi từ đầu lượt thử. Các ô lưu chiến dịch vẫn được giữ nguyên.'
 const name=campaignNames[region]
 try{
  const record=await read(region,true)??await read(region,false)
  if(!record)return name+' chưa có mốc lưu. Sau khi tải lại, chọn vùng này để bắt đầu trận mới.'
  const camp=record.version===2&&record.intermission
  const stage=camp?'trại sau đợt '+record.wave:'đầu đợt '+record.wave
  return 'Sau khi tải lại, chọn '+name+' trên bản đồ rồi bấm “Tiếp tục” để trở về '+stage+'.'
 }catch{
  return 'Chưa đọc được tiến độ trên thiết bị này. Tải lại rồi kiểm tra ô lưu của '+name+' trên bản đồ.'
 }
}

// Keep the fallback independent of the game's mutable menu and canvas.
// The modal makes the HUD inert and remains until the user chooses reload.
export function showRecovery(region?:Campaign,preview=false){
 const dialog=document.createElement('dialog')
 dialog.id='context-recovery'
 dialog.setAttribute('aria-labelledby','recovery-title')
 dialog.setAttribute('aria-describedby','recovery-checkpoint')
 dialog.innerHTML=`<small>Trấn Ma Quan</small>
  <h2 id="recovery-title" tabindex="-1" autofocus>${region?'Mất kết nối đồ họa':'Không thể mở WebGL 2'}</h2>
  <p id="recovery-checkpoint" role="status"></p>
  <button type="button" id="recovery-reload" class="primary">Tải lại</button>`
 const status=dialog.querySelector('p')!
 const reload=dialog.querySelector('button')!
 reload.onclick=()=>location.reload()
 dialog.oncancel=e=>e.preventDefault()
 dialog.onclick=e=>e.stopPropagation()
 // Stop battle shortcuts, including Escape and the key that skips a
 // victory tour. Keep native keyboard activation of the reload button.
 window.addEventListener('keydown',e=>e.stopImmediatePropagation(),true)
 document.body.append(dialog)
 dialog.showModal()
 function report(text:string){
  status.textContent=text
  status.dataset.ready='true'
 }
 if(region){
  status.textContent='Đang kiểm tra mốc lưu trên thiết bị…'
  void recoveryMessage(region,preview).then(report)
 }else report('Hãy bật tăng tốc đồ họa hoặc dùng trình duyệt hỗ trợ WebGL 2, sau đó tải lại trò chơi.')
}
