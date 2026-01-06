
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

const supabaseUrl = 'https://egtqcmxqfrbtvgguvxat.supabase.co';
const supabaseKey = 'sb_publishable_KPhfgmHZGkxnHlweYEN6JQ_zNGrAvBr';

export const supabase = createClient(supabaseUrl, supabaseKey);
