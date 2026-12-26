import {expect,test,vi} from 'vitest'
import {Game} from './game'
import {snapshot,type CampaignRecord} from './save'
import {recoveryMessage} from './contextRecovery'

test('context loss reads the last persisted camp even if the current fight has progressed',async()=>{
 const g=new Game()
 g.startPass('grove')
 g.wave=3
 g.state='intermission'
 const record=snapshot(g,0)
 g.next()
 const read=vi.fn(async()=>record)
 const message=await recoveryMessage('grove',false,read)
 expect(message).toContain('U Minh Cốc')
 expect(message).toContain('trại sau đợt 3')
 expect(read.mock.calls).toEqual([['grove',true]])
 expect(g.state).toBe('combat')
})

test('recovery follows legacy map slots when no continuous campaign record is present',async()=>{
 const legacy:CampaignRecord={version:1,wave:4,hp:780,mana:40,level:2,gold:33,gems:1}
 const read=vi.fn(async (_region:string,unified:boolean)=>unified?undefined:legacy)
 expect(await recoveryMessage('coast',false,read)).toContain('đầu đợt 4')
 expect(read.mock.calls).toEqual([['coast',true],['coast',false]])
})

test('preview, empty slots and storage errors never promise a checkpoint',async()=>{
 const empty=vi.fn(async()=>undefined)
 expect(await recoveryMessage('abyss',true,empty)).toContain('chơi thử')
 expect(empty).not.toHaveBeenCalled()
 expect(await recoveryMessage('abyss',false,empty)).toContain('Ma Vực chưa có mốc lưu')
 const unavailable=async()=>{throw Error('storage unavailable')}
 expect(await recoveryMessage('heaven',false,unavailable)).toContain('Chưa đọc được tiến độ')
})
