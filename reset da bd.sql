-- Nuclear Reset: Apaga TUDO em todas as tabelas
TRUNCATE TABLE 
    comments, 
    history_entries, 
    subtasks, 
    tasks, 
    attachments, 
    risks, 
    test_cases, 
    requirements, 
    project_members, 
    projects, 
    alerts, 
    command_notes, 
    users 
CASCADE;