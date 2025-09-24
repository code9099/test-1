import { supabase } from './client';
import { 
  MapPin, Trash2, Construction, LightbulbOff, Plus, FileText,
  Building, Shield, AlertTriangle, Droplets, Zap, Wifi, 
  Map as MapIcon, Bus, Wind, Landmark, User, Briefcase,
  BookOpen, GraduationCap, Stethoscope
} from "lucide-react";
import { LucideIcon } from "lucide-react";

export interface IssueType {
  id: string;
  code: string;
  name: string;
  description: string;
  icon_name: string;
  is_active: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string;
  contact_email: string;
  contact_phone: string;
  is_active: boolean;
  issue_types: IssueType[];
}

export interface Constituency {
  id: string;
  name: string;
  is_active: boolean;
}

export interface RepresentativeInitiative {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
}

export interface Representative {
  id: string;
  name: string;
  party: string;
  education: string;
  history: string;
  is_active: boolean;
  constituency: Constituency;
  initiatives: RepresentativeInitiative[];
}

// Icon mapping
const iconMap: Record<string, LucideIcon> = {
  'MapIcon': MapIcon,
  'Trash2': Trash2,
  'Construction': Construction,
  'LightbulbOff': LightbulbOff,
  'Plus': Plus,
  'FileText': FileText,
  'Building': Building,
  'Shield': Shield,
  'AlertTriangle': AlertTriangle,
  'Droplets': Droplets,
  'Zap': Zap,
  'Wifi': Wifi,
  'Bus': Bus,
  'Wind': Wind,
  'Landmark': Landmark,
  'User': User,
  'Briefcase': Briefcase,
  'BookOpen': BookOpen,
  'GraduationCap': GraduationCap,
  'Stethoscope': Stethoscope,
};

// Get all departments with their issue types
export const getAllDepartments = async (): Promise<{
  success: boolean;
  departments?: Department[];
  error?: string;
}> => {
  try {
    const { data: departments, error } = await supabase
      .from('departments')
      .select(`
        *,
        issue_types(*)
      `)
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.error('Error fetching departments:', error);
      return { success: false, error: error.message };
    }

    // Transform the data to include icons
    const transformedDepartments = departments?.map(dept => ({
      ...dept,
      issue_types: dept.issue_types?.map(issueType => ({
        ...issueType,
        icon: iconMap[issueType.icon_name] || FileText
      })) || []
    })) || [];

    return { success: true, departments: transformedDepartments };
  } catch (error) {
    console.error('Unexpected error fetching departments:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get issue types for a specific department
export const getIssueTypesByDepartment = async (departmentId: string): Promise<{
  success: boolean;
  issueTypes?: IssueType[];
  error?: string;
}> => {
  try {
    const { data: issueTypes, error } = await supabase
      .from('issue_types')
      .select('*')
      .eq('department_id', departmentId)
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.error('Error fetching issue types:', error);
      return { success: false, error: error.message };
    }

    // Transform to include icons
    const transformedIssueTypes = issueTypes?.map(issueType => ({
      ...issueType,
      icon: iconMap[issueType.icon_name] || FileText
    })) || [];

    return { success: true, issueTypes: transformedIssueTypes };
  } catch (error) {
    console.error('Unexpected error fetching issue types:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get all constituencies
export const getAllConstituencies = async (): Promise<{
  success: boolean;
  constituencies?: Constituency[];
  error?: string;
}> => {
  try {
    const { data: constituencies, error } = await supabase
      .from('constituencies')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.error('Error fetching constituencies:', error);
      return { success: false, error: error.message };
    }

    return { success: true, constituencies: constituencies || [] };
  } catch (error) {
    console.error('Unexpected error fetching constituencies:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get representative details by constituency
export const getRepresentativeByConstituency = async (constituencyName: string): Promise<{
  success: boolean;
  representative?: Representative;
  error?: string;
}> => {
  try {
    const { data: representative, error } = await supabase
      .from('representatives')
      .select(`
        *,
        constituency:constituencies(*),
        initiatives:representative_initiatives(*)
      `)
      .eq('constituency.name', constituencyName)
      .eq('is_active', true)
      .single();

    if (error) {
      console.error('Error fetching representative:', error);
      return { success: false, error: error.message };
    }

    return { success: true, representative: representative || null };
  } catch (error) {
    console.error('Unexpected error fetching representative:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get all representatives
export const getAllRepresentatives = async (): Promise<{
  success: boolean;
  representatives?: Representative[];
  error?: string;
}> => {
  try {
    const { data: representatives, error } = await supabase
      .from('representatives')
      .select(`
        *,
        constituency:constituencies(*),
        initiatives:representative_initiatives(*)
      `)
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.error('Error fetching representatives:', error);
      return { success: false, error: error.message };
    }

    return { success: true, representatives: representatives || [] };
  } catch (error) {
    console.error('Unexpected error fetching representatives:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};
