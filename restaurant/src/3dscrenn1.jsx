import { OrbitControls } from '@react-three/drei'
import { useLoader, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import React, { useMemo } from 'react'
import { DoubleSide } from 'three'
import * as THREE from 'three'
import { Camera } from 'three'
import { PerspectiveCamera } from '@react-three/drei'
import { pingpong } from 'three/src/math/MathUtils.js'
import { PI } from 'three/src/nodes/math/MathNode.js'

const Three = (props) => {
  const { size } = useThree()
  const isMobile = size.width < 640
  const {scene}=useGLTF('/candle.glb')
  const clonedScene=useMemo(() => scene.clone(), [scene])
  const ra=2
  const img1=useLoader(THREE.TextureLoader,props.item[0])
  const img2=useLoader(THREE.TextureLoader,props.item[1])
  const img3=useLoader(THREE.TextureLoader,props.item[2])
  const img4=useLoader(THREE.TextureLoader,props.item[3])
  const img5=useLoader(THREE.TextureLoader,props.item[4])
  const img6=useLoader(THREE.TextureLoader,props.item[5])
  const img7=useLoader(THREE.TextureLoader,props.item[6])
  const img8=useLoader(THREE.TextureLoader,props.item[7])

  return (
    <>
    <directionalLight position={[5,5,5]} intensity={8}/>
    <ambientLight intensity={0.5}/>
    <OrbitControls target={[2,0,0]} enableZoom={false} minPolarAngle={Math.PI/3} maxPolarAngle={Math.PI/3} enableDamping={true} autoRotate={true} autoRotateSpeed={0.3}/>
    <PerspectiveCamera makeDefault fov={isMobile ? 40 : 25} position={[0,0,6]}/>
    <pointLight intensity={60} color={"#ffaa44"} position={[2,1.6,0]}/>
    <primitive object={clonedScene} position={[2,0,0]} />
    <mesh position={[2+Math.cos(0)*ra,0,Math.sin(0)*ra]} rotation={[0,Math.PI/2,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img1} side={DoubleSide}/>
    </mesh>
    
    <mesh position={[2+Math.cos(Math.PI/4)*ra,0,Math.sin(Math.PI/4)*ra]} rotation={[0,Math.PI/4,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img2} side={DoubleSide}/>
    </mesh>
  
    <mesh position={[2+Math.cos(Math.PI/2)*ra,0,Math.sin(Math.PI/2)*ra]} rotation={[0,0,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img3} side={DoubleSide}/>
    </mesh>
  
<mesh position={[2+Math.cos(3*Math.PI/4)*ra,0,Math.sin(3*Math.PI/4)*ra]} rotation={[0,7*Math.PI/4,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img4} side={DoubleSide}/>
    </mesh>    
    
    <mesh position={[2+Math.cos(Math.PI)*ra,0,Math.sin(Math.PI)*ra]} rotation={[0,6*Math.PI/4,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img5} side={DoubleSide}/>
    </mesh>    
    <mesh position={[2+Math.cos(5*Math.PI/4)*ra,0,Math.sin(5*Math.PI/4)*ra]} rotation={[0,5*Math.PI/4,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img6} side={DoubleSide}/>
    </mesh>    
 <mesh position={[2+Math.cos(6*Math.PI/4)*ra,0,Math.sin(6*Math.PI/4)*ra]} rotation={[0,Math.PI,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img7} side={DoubleSide}/>
    </mesh>    
 <mesh position={[2+Math.cos(7*Math.PI/4)*ra,0,Math.sin(7*Math.PI/4)*ra]} rotation={[0,3*Math.PI/4,0]}>
    <planeGeometry/>
    <meshBasicMaterial map={img8} side={DoubleSide}/>
    </mesh>    


    </>
  )
}

export default Three