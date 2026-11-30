export type Json = string | number | boolean | null | {
    [key: string]: Json | undefined;
} | Json[];
export type Database = {
    "public": {
        Tables: {
            "profiles": {
                Row: {
                    "display_name": string;
                    "global_role": Database["public"]['Enums']["global_role"];
                    "id": string;
                };
                ComputedFields: never;
                Insert: {
                    "display_name": string;
                    "global_role"?: Database["public"]['Enums']["global_role"];
                    "id": string;
                };
                Update: {
                    "display_name"?: string;
                    "global_role"?: Database["public"]['Enums']["global_role"];
                    "id"?: string;
                };
                Relationships: [
                ];
            };
            "task_groups": {
                Row: {
                    "created_at": string;
                    "description": string | null;
                    "id": string;
                    "name": string;
                    "workspace_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: string;
                    "name": string;
                    "workspace_id": string;
                };
                Update: {
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: string;
                    "name"?: string;
                    "workspace_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "task_groups_workspace_id_fkey";
                        columns: ["workspace_id"];
                        isOneToOne: false;
                        referencedRelation: "workspaces";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "tasks": {
                Row: {
                    "assignee_id": string | null;
                    "created_at": string;
                    "deleted_at": string | null;
                    "deleted_by": string | null;
                    "description": string | null;
                    "group_id": string | null;
                    "id": string;
                    "status": Database["public"]['Enums']["task_status"];
                    "title": string;
                    "workspace_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "assignee_id"?: string | null;
                    "created_at"?: string;
                    "deleted_at"?: string | null;
                    "deleted_by"?: string | null;
                    "description"?: string | null;
                    "group_id"?: string | null;
                    "id"?: string;
                    "status"?: Database["public"]['Enums']["task_status"];
                    "title": string;
                    "workspace_id": string;
                };
                Update: {
                    "assignee_id"?: string | null;
                    "created_at"?: string;
                    "deleted_at"?: string | null;
                    "deleted_by"?: string | null;
                    "description"?: string | null;
                    "group_id"?: string | null;
                    "id"?: string;
                    "status"?: Database["public"]['Enums']["task_status"];
                    "title"?: string;
                    "workspace_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "tasks_deleted_by_fkey";
                        columns: [
                            "deleted_by"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "tasks_workspace_id_assignee_id_fkey";
                        columns: [
                            "workspace_id",
                            "assignee_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "workspace_memberships";
                        referencedColumns: [
                            "workspace_id",
                            "user_id"
                        ];
                    },
                    {
                        foreignKeyName: "tasks_workspace_id_group_id_fkey";
                        columns: ["workspace_id", "group_id"];
                        isOneToOne: false;
                        referencedRelation: "task_groups";
                        referencedColumns: ["workspace_id", "id"];
                    },
                    {
                        foreignKeyName: "tasks_workspace_id_fkey";
                        columns: [
                            "workspace_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "workspaces";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "workspace_invites": {
                Row: {
                    "code_hash": string;
                    "workspace_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "code_hash": string;
                    "workspace_id": string;
                };
                Update: {
                    "code_hash"?: string;
                    "workspace_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "workspace_invites_workspace_id_fkey";
                        columns: [
                            "workspace_id"
                        ];
                        isOneToOne: true;
                        referencedRelation: "workspaces";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "workspace_memberships": {
                Row: {
                    "deleted_at": string | null;
                    "deleted_by": string | null;
                    "role": Database["public"]['Enums']["workspace_role"];
                    "user_id": string;
                    "workspace_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "deleted_at"?: string | null;
                    "deleted_by"?: string | null;
                    "role"?: Database["public"]['Enums']["workspace_role"];
                    "user_id": string;
                    "workspace_id": string;
                };
                Update: {
                    "deleted_at"?: string | null;
                    "deleted_by"?: string | null;
                    "role"?: Database["public"]['Enums']["workspace_role"];
                    "user_id"?: string;
                    "workspace_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "workspace_memberships_deleted_by_fkey";
                        columns: [
                            "deleted_by"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "workspace_memberships_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "workspace_memberships_workspace_id_fkey";
                        columns: [
                            "workspace_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "workspaces";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "workspaces": {
                Row: {
                    "created_at": string;
                    "deleted_at": string | null;
                    "deleted_by": string | null;
                    "id": string;
                    "name": string;
                    "ungrouped_description": string | null;
                    "ungrouped_name": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "deleted_at"?: string | null;
                    "deleted_by"?: string | null;
                    "id"?: string;
                    "name": string;
                    "ungrouped_description"?: string | null;
                    "ungrouped_name"?: string;
                };
                Update: {
                    "created_at"?: string;
                    "deleted_at"?: string | null;
                    "deleted_by"?: string | null;
                    "id"?: string;
                    "name"?: string;
                    "ungrouped_description"?: string | null;
                    "ungrouped_name"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "workspaces_deleted_by_fkey";
                        columns: [
                            "deleted_by"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            "archive_task": {
                Args: {
                    "target_task": string;
                    "target_workspace": string;
                };
                Returns: undefined;
            };
            "archive_workspace": {
                Args: {
                    "target_workspace": string;
                };
                Returns: undefined;
            };
            "archive_workspace_member": {
                Args: {
                    "target_user": string;
                    "target_workspace": string;
                };
                Returns: undefined;
            };
            "change_task_status": {
                Args: {
                    "new_status": Database["public"]['Enums']["task_status"];
                    "target_task": string;
                    "target_workspace": string;
                };
                Returns: undefined;
            };
            "create_task_group": {
                Args: { "target_workspace": string; "group_name": string };
                Returns: string;
            };
            "create_workspace": {
                Args: {
                    "workspace_name": string;
                };
                Returns: {
                    "invite_code": string;
                    "workspace_id": string;
                }[];
            };
            "join_workspace": {
                Args: {
                    "invitation_code": string;
                };
                Returns: string;
            };
            "list_workspace_members": {
                Args: {
                    "target_workspace": string;
                };
                Returns: {
                    "display_name": string;
                    "role": Database["public"]['Enums']["workspace_role"];
                    "user_id": string;
                }[];
            };
            "list_workspace_tasks": {
                Args: {
                    "only_mine": boolean;
                    "target_workspace": string;
                };
                Returns: {
                    "assignee_id": string;
                    "assignee_name": string;
                    "description": string;
                    "group_id": string | null;
                    "id": string;
                    "status": Database["public"]['Enums']["task_status"];
                    "title": string;
                }[];
            };
            "move_task": {
                Args: { "target_workspace": string; "target_task": string; "target_group": string | null };
                Returns: undefined;
            };
            "duplicate_task_group": {
                Args: { "target_workspace": string; "target_group": string | null };
                Returns: string;
            };
            "rename_task_group": {
                Args: { "target_workspace": string; "target_group": string | null; "group_name": string };
                Returns: undefined;
            };
            "update_task_group": {
                Args: {
                    "target_workspace": string;
                    "target_group": string | null;
                    "group_name": string;
                    "group_description": string;
                };
                Returns: undefined;
            };
            "save_task": {
                Args: {
                    "target_task"?: string;
                    "target_workspace": string;
                    "task_assignee"?: string;
                    "task_description"?: string;
                    "task_group"?: string;
                    "task_title": string;
                };
                Returns: string;
            };
            "set_global_role": {
                Args: {
                    "new_role": Database["public"]['Enums']["global_role"];
                    "target_user": string;
                };
                Returns: undefined;
            };
            "set_workspace_member": {
                Args: {
                    "new_role": Database["public"]['Enums']["workspace_role"];
                    "target_user": string;
                    "target_workspace": string;
                };
                Returns: undefined;
            };
            "update_profile_name": {
                Args: {
                    "new_name": string;
                };
                Returns: undefined;
            };
        };
        Enums: {
            "global_role": "user" | "super_admin";
            "task_status": "pending" | "in_progress" | "completed";
            "workspace_role": "scrum_master" | "developer";
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};
