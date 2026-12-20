import { Canvas } from '@react-three/fiber'
import React from 'react'
import Three from './3dscrenn1'
const Cmp1 = () => {
  const item = [
  'https://static.vecteezy.com/system/resources/thumbnails/023/009/485/small_2x/abstract-animal-owl-portrait-with-colorful-double-exposure-paint-with-generative-ai-free-photo.jpeg',

  'https://cdn.pixabay.com/photo/2022/03/27/11/23/cat-7094808_640.jpg',

  'https://images.pexels.com/photos/29665999/pexels-photo-29665999.jpeg?cs=srgb&dl=pexels-ethan-sarkar-2060961318-29665999.jpg&fm=jpg',

  'https://thumbs.dreamstime.com/b/cute-bunny-holding-flower-surrounded-butterflies-sunny-meadow-small-fluffy-bunny-sits-vibrant-meadow-softly-352679876.jpg',

  'https://png.pngtree.com/thumb_back/fw800/background/20240331/pngtree-cute-girl-image_15699627.jpg',

  'https://th.bing.com/th/id/OIP.HoZs_EkkQpzKBSggFyQIzgHaEa?r=0&o=7rm=3&rs=1&pid=ImgDetMain&o=7&rm=3',

  'https://tse2.mm.bing.net/th/id/OIP.12RFNe3A33e5ZGT20___UwHaEK?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',

  'https://tse3.mm.bing.net/th/id/OIP.Sbb8F71c6FsP6nPY48L06QHaEK?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
]
  return (
    <div className='h-full flex-1 w-full'>
    <Canvas>
        <Three item={item}/>
    </Canvas>
    </div>
  )
}

export default Cmp1