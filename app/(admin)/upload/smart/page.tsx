import { Topbar } from "@/components/Topbar";
import { SmartUploadForm } from "@/components/SmartUploadForm";

export default function SmartUploadPage() {
  return (
    <div>
      <Topbar
        title="Smart Upload"
        subtitle="Upload multiple files in any format. Columns are mapped automatically, and you can provide admin overrides for missing fields."
      />
      <SmartUploadForm />
    </div>
  );
}
