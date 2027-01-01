'use client';
import dynamic from 'next/dynamic';
import './scene3d.css';

/* Client-only entry points for the inner-page 3D scenes (server pages import these). */
const blank = () => <div className="s3-host" aria-hidden />;
export const GovStack3D = dynamic(() => import('./GovStack'), { ssr: false, loading: blank });
export const Islands3D = dynamic(() => import('./Islands'), { ssr: false, loading: blank });
export const Records3D = dynamic(() => import('./Records'), { ssr: false, loading: blank });
export const DataCubes3D = dynamic(() => import('./DataCubes'), { ssr: false, loading: blank });
export const Rack3D = dynamic(() => import('./Rack'), { ssr: false, loading: blank });
export const Vault3D = dynamic(() => import('./Vault'), { ssr: false, loading: blank });
export const TrainServe3D = dynamic(() => import('./TrainServe'), { ssr: false, loading: blank });
export const Fabric3D = dynamic(() => import('./Fabric'), { ssr: false, loading: blank });
export const HowLine3D = dynamic(() => import('./HowLine'), { ssr: false, loading: blank });
export const Facility3D = dynamic(() => import('./Facility'), { ssr: false, loading: blank });
export const DocDesk3D = dynamic(() => import('./DocDesk'), { ssr: false, loading: blank });
export const DashRoom3D = dynamic(() => import('./DashRoom'), { ssr: false, loading: blank });
