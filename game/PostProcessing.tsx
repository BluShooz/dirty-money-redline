import { EffectComposer, Bloom, Noise, Vignette, ToneMapping } from '@react-three/postprocessing'; // MotionBlur is separate? 
// react-three/postprocessing exports MotionBlur if installed?
// Usually need specialized MotionBlur effect or pass. 
// For now, standard stack.
import { BlendFunction } from 'postprocessing';

export function GameEffects() {
    return (
        <EffectComposer>
            <Bloom
                luminanceThreshold={0.8}
                mipmapBlur
                intensity={0.8}
                radius={0.6} // Cinematic bloom
            />
            <Noise opacity={0.15} blendFunction={BlendFunction.OVERLAY} />
            <Vignette eskil={false} offset={0.1} darkness={0.8} />
            <ToneMapping
                adaptive={true}
                resolution={256}
                middleGrey={0.5}
                maxLuminance={16.0}
                averageLuminance={1.0}
                adaptationRate={1.0}
            />

        </EffectComposer>
    );
}
