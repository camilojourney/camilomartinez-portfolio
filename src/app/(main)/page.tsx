import BoardHome from '@/components/projects/BoardHome'
import PageShell from '@/components/shared/page-shell'
import type { Metadata } from 'next'
export const metadata:Metadata={description:'AI evaluation and implementation analyst. Explore the stage path and six selected projects.'}
export default function Home(){return <PageShell currentPage="home" maxWidth="full"><BoardHome/></PageShell>}
