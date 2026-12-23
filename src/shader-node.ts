import type {Node} from 'three/webgpu'
import type {ShaderNodeObject} from 'three/tsl'

// Any expression of the shader graph, whatever operation produced it.
export type Flow=ShaderNodeObject<Node>
