import type { Metadata } from "next";
import { Voorstel } from "@imprint/plugin-omnium/diensten";

/** Look at a modelvoorstel: a branch of a Studio project, its diagrams and its differences with the main project. Read only. */

export const metadata: Metadata = { title: "Voorstel bekijken" };

type Props = { searchParams: Promise<{ project?: string; diagram?: string }> };

const diagramHref = (project: string, profiel: string, diagram: string) =>
  `/diensten/voorstel/diagram?${new URLSearchParams({ project, profiel, diagram })}`;

export default async function VoorstelBekijken({ searchParams }: Props) {
  const q = await searchParams;
  return <Voorstel basis="/diensten/voorstel" diagramHref={diagramHref} project={q.project} diagram={q.diagram} />;
}
