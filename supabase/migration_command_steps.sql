-- Migration to add steps to command_notes
ALTER TABLE command_notes ADD COLUMN IF NOT EXISTS steps JSONB DEFAULT '[]'::jsonb;

-- Update RLS if needed (though usually not needed for new columns if policy is on the table)
