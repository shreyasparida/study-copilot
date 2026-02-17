import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://arlddpefpmkewujqqwqp.supabase.co";
const supabaseAnonKey = "sb_publishable_45AEN7yYuQLSxVWROgSLnw_T0pXntOK";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
