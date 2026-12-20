import React from 'react'
import Three from './3dscrenn1'
import { Canvas } from '@react-three/fiber'
const Cmp2 = () => {
 const item1=
[
'https://th.bing.com/th/id/OIP.ROA5foNQLtAsAmq8eqQMmgHaJQ?w=181&h=226&c=7&r=0&o=7&pid=1.7&rm=3',
'https://th.bing.com/th/id/OIP.IfX1sy5Zob6gFLqxfl-2oAHaJQ?w=181&h=226&c=7&r=0&o=7&pid=1.7&rm=3',
'https://th.bing.com/th/id/OIP.Vb4L_iBbilLwSlx8hCk0KAHaNQ?w=181&h=325&c=7&r=0&o=7&pid=1.7&rm=3',
'https://th.bing.com/th/id/OIP.lrC3Behmq8Aalc2couVZLQHaHa?w=181&h=181&c=7&r=0&o=7&pid=1.7&rm=3',
'https://images.pexels.com/photos/17993730/pexels-photo-17993730.jpeg?cs=srgb&dl=pexels-sai-krishna-179319646-17993730.jpg&fm=jpg',
'https://images.pexels.com/photos/27731740/pexels-photo-27731740.jpeg?cs=srgb&dl=pexels-lisa-albers-1641847152-27731740.jpg&fm=jpg',
'https://tse3.mm.bing.net/th/id/OIP._30LrqvdZUZ-iYXu4SAZ_gHaE8?r=0&w=900&h=601&rs=1&pid=ImgDetMain&o=7&rm=3',
'https://tse2.mm.bing.net/th/id/OIP.T_8czm3E-eFsNv_OJc0GVAHaLG?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
]
  return (
    <div className='h-full bg-blue-400 flex-1 w-full'>
      <Canvas>
<Three item={item1}/>
</Canvas>
    </div>
  )
}
export default Cmp2