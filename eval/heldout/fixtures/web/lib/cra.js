import { createClient } from "@supabase/supabase-js";
export default createClient(process.env.REACT_APP_SUPABASE_URL, process.env.REACT_APP_SUPABASE_SERVICE_ROLE_KEY); // EXPECT manaa.supabase.service-role-in-client
