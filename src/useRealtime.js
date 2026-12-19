import inbox from './store/inbox'
import {useEffect} from 'react'
import getEcho from './utils/echo'
import posts from './store/usePostStore'
import chat from './store/useChatStore'
import dm from './store/useDirectMessageStore'
import client from './api/client'

export default function useRealtime(id,token){
 const group=chat(s=>s.activeGroupId)
 useEffect(()=>{
 if(!id||!token)return
 const echo=getEcho(token),seen=new Set(),requests=new Map()
 let active=true
 const feed=echo.channel('feed')
 function once(e){
 if(seen.has(e.eventId))return false
 seen.add(e.eventId)
 if(seen.size>500)seen.delete(seen.values().next().value)
 return true
 }
 for(const kind of ['PostCreated','PostUpdated','PostDeleted','ReactionChanged','CommentCreated','CommentDeleted']){
 feed.listen(kind,async e=>{
 if(!once(e))return
 const key=e.postId
 requests.set(key,e.eventId)
 if(kind==='PostCreated'){
 posts.setState(s=>({pending:[...new Set([...(s.pending||[]),key])].filter(id=>!s.posts.some(p=>p.id===id))}))
 return
 }
 if(kind==='PostDeleted'){
 const keep=p=>p.id!==key
 posts.setState(s=>({profilePosts:s.profilePosts.filter(keep),posts:s.posts.filter(keep),trendingPosts:s.trendingPosts.filter(keep),currentPost:s.currentPost?.id===key?null:s.currentPost,pending:s.pending?.filter(i=>i!==key)}))
 return
 }
 if(kind.startsWith('Comment'))window.dispatchEvent(new CustomEvent('thread',{detail:key}))
 const state=posts.getState()
 if(![...state.profilePosts,...state.posts,...state.trendingPosts,state.currentPost].some(p=>p?.id===key))return
 try{const res=await client.get('/posts/'+key)
 if(active&&requests.get(key)===e.eventId)state.syncPost(res.data.data)
 }catch{/* Deleted while refreshing */}
 })
 }
 const personal='user.'+id,direct='direct-chat.'+id
 const refresh=()=>inbox.getState().load()
 refresh()
 echo.connector.pusher.connection.bind('connected',refresh)
 echo.private(personal).listen('NotificationCreated',e=>{if(once(e))refresh()}).listen('DirectChanged',e=>{
 if(!once(e))return
 const s=dm.getState()
 if([e.sender,e.receiver].includes(s.activeChatReceiverId))s.fetchMessages(s.activeChatReceiverId)
 s.fetchConversations()
 })
 echo.private(direct).listen('DirectMessageSent',data=>dm.getState().addIncomingMessage(data)).listenForWhisper('incoming-call',data=>{
 if(data.callerId!==id)window.dispatchEvent(new CustomEvent('incoming-call',{detail:data}))
 })
 echo.join('online').here(online=>posts.setState({online})).joining(u=>posts.setState(s=>({online:[...(s.online||[]).filter(v=>v.id!==u.id),u]}))).leaving(u=>posts.setState(s=>({online:(s.online||[]).filter(v=>v.id!==u.id)}))).listenForWhisper('typing',d=>{
 if(!chat.getState().activeGroupId)chat.getState().setUserTyping(d.userId,d.nickname,d.isTyping)
 })
 return ()=>{active=false;echo.connector.pusher.connection.unbind('connected',refresh);inbox.getState().reset();for(const name of ['feed','online',personal,direct])echo.leave(name)
 posts.setState({online:[],pending:[],posts:[],profilePosts:[],trendingPosts:[],currentPost:null,searchQuery:''})}
 },[id,token])
 useEffect(()=>{
 if(!id||!token)return
 const echo=getEcho(token),name=group?'group-chat.'+group:'chat'
 const s=chat.getState()
 const room=echo.join(name).here(s.setOnlineUsers).joining(s.addOnlineUser).leaving(u=>s.removeOnlineUser(u.id))
 .listen('ChatMessageSent',s.addMessage)
 .listen('MessageUpdated',d=>s.applyMessageEdit(d.id,d.content,d.edited_at))
 .listen('MessageDeleted',d=>s.applyMessageDelete(d.id))
 .listen('MessagePinned',d=>s.applyMessagePin(d.id,d.pinned_at))
 if(group)room.listenForWhisper('typing',d=>s.setUserTyping(d.userId,d.nickname,d.isTyping))
 return ()=>echo.leave(name)
 },[group,id,token])
}
