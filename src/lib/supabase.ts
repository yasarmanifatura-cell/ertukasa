import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://wuxsznqzluvysjgqgnpc.supabase.co'
const supabaseKey = 'sb_publishable_uiOKovQAxoW8tqSQNO-H6Q_x6Jrox6w'

export const supabase = createClient(supabaseUrl, supabaseKey)