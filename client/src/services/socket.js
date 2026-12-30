import { io } from 'socket.io-client';
import { getSocketAccessToken } from '../api/axios';
const url=import.meta.env.DEV?(import.meta.env.VITE_SOCKET_URL||'http://localhost:5000'):'https://hackaknight.onrender.com';
export function createInterviewSocket() {
 return io(url,{autoConnect:false,reconnection:true,reconnectionAttempts:3,timeout:20000,
   auth:cb=>getSocketAccessToken().then(token=>cb({token})).catch(()=>cb({})),
   transports:['websocket','polling']});
}
export async function interviewRequest(socket,event,data={}) {
 if(!socket?.connected)throw new Error('Interview connection is offline. Reconnect and retry.');
 const token=await getSocketAccessToken();
 const response=await socket.timeout(25000).emitWithAck(event,{...data,token});
 if(!response?.ok)throw new Error(response?.error||'Interview request failed.');
 return response.data;
}
