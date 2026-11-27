import { Shelf } from '@/components/projects/BoardProject'
import PageShell from '@/components/shared/page-shell'
import type { Metadata } from 'next'
export const metadata:Metadata={title:'Projects',description:'Choose a question. See how the project answers it.'}
export default function ProjectsPage(){return <PageShell currentPage="projects" maxWidth="full"><Shelf/></PageShell>}
