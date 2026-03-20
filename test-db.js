const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  console.log("Testing students upsert...");
  const { error: studentError, data } = await supabase
    .from("students")
    .upsert([{
      enrollment_no: "TEST1234",
      full_name: "Test User",
      department: "IT",
      semester: 2
    }], { onConflict: "enrollment_no" });
  
  if (studentError) {
    console.error("Student error:", studentError);
  } else {
    console.log("Student upsert ok", data);
  }

  console.log("Testing timetable_entries insert...");
  // ...
}

test();
