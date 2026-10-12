import Link from "next/link";

import { RequisitionForm } from "@/components/requisition-form";
import { columns } from "@/lib/meridian";

export const dynamic = "force-dynamic";

export default async function NewRequisition() {
  const cols = await columns("Requisitions").catch(() => []);
  return (
    <>
      <Link href="/" className="text-sm text-brand hover:underline">← Job requisitions</Link>
      <h1 className="mt-2 mb-6 text-2xl font-semibold">New requisition</h1>
      <section className="rounded-lg border border-line bg-card p-6">
        <RequisitionForm isNew columns={cols} initial={{ requisition_id: "", role_title: "", jd_status: "none" }} />
      </section>
    </>
  );
}
