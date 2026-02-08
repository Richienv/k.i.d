import { DeploymentProgress } from './deployment-progress'

export default function DeploymentProgressPage({
  params,
}: {
  params: Promise<{ jobId: string }>
}) {
  return <DeploymentProgress params={params} />
}
