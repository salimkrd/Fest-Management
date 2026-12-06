import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import type { Category, Competition, Participant, Team } from '@/types/fest';
import { FestivalSetupExportService } from '../festivalSetupExportService';

const getRowValues = (workbook: ExcelJS.Workbook, sheetName: string, rowNumber: number, columnCount: number) =>
  Array.from({ length: columnCount }, (_, index) =>
    workbook.getWorksheet(sheetName)!.getRow(rowNumber).getCell(index + 1).value
  );

const categories: Category[] = [
  {
    id: 'cat-jr',
    code: 'CAT-JR',
    name: 'Junior',
    ageRange: '11-14 yrs',
    classRange: 'Class 5-7',
    eligibility: 'Upper Primary Students',
    participantEligibility: 'OPEN_TO_ALL',
    status: 'ACTIVE',
    enrolledCount: 0,
    competitionsCount: 1
  }
];

const teams: Team[] = [
  {
    id: 'team-1',
    code: 'ABH',
    name: 'Abhinaya House',
    color: '#2563EB',
    zone: 'North Wing',
    managerName: '',
    managerEmail: '',
    managerPhone: '',
    contestantsCount: 0,
    eventsCount: 0,
    totalPoints: 0,
    soloPoints: 0,
    groupPoints: 0,
    rank: 1,
    firstCount: 0,
    secondCount: 0,
    thirdCount: 0,
    portalAccess: true,
    status: 'ACTIVE'
  }
];

const competitions: Competition[] = [
  {
    id: 'comp-1',
    code: 'CMP-01',
    name: 'Group Song',
    categoryId: 'cat-jr',
    categoryName: 'Junior',
    type: 'GROUP',
    performanceMode: 'STAGE',
    groupSize: 5,
    entriesCount: 0,
    stageId: '',
    stageName: '',
    assignedJudges: [],
    status: 'SCHEDULED',
    date: '',
    timeSlot: '',
    durationMinutes: 90,
    maxEntriesPerTeam: 1,
    criteria: [
      { id: 'c1', name: 'Melody & Rhythm', maxMarks: 40 },
      { id: 'c2', name: 'Harmony', maxMarks: 35 }
    ]
  }
];

const participants: Participant[] = [
  {
    id: 'participant-1',
    bib: '#1001',
    name: 'Amina Fathima',
    place: 'Kozhikode',
    email: 'amina@example.com',
    phone: '9876543210',
    teamId: 'team-1',
    teamCode: 'OLD',
    teamName: 'Old Team Name',
    categoryId: 'cat-jr',
    categoryName: 'Old Category Name',
    classGrade: 'Class 6',
    dob: '2014-05-12',
    photoUrl: '',
    registeredEventIds: [],
    idStatus: 'GENERATED',
    remarks: 'Transport required'
  }
];

describe('FestivalSetupExportService', () => {
  it('creates the same five worksheet names and exact template headers', () => {
    const workbook = FestivalSetupExportService.generateWorkbook({
      categories, teams, competitions, participants
    });

    expect(workbook.worksheets.map(sheet => sheet.name)).toEqual([
      'Categories', 'Teams', 'Competitions', 'Participants', 'Instructions'
    ]);
    expect(getRowValues(workbook, 'Categories', 1, 7)).toEqual([
      'Code', 'Name', 'Age Range', 'Class Range', 'Eligibility', 'Participant Eligibility', 'Status'
    ]);
    expect(getRowValues(workbook, 'Teams', 1, 5)).toEqual([
      'Code', 'Name', 'Color', 'Zone', 'Status'
    ]);
    expect(getRowValues(workbook, 'Competitions', 1, 10)).toEqual([
      'Code', 'Name', 'Category Code', 'Category Name', 'Type', 'Performance Mode',
      'Group Size', 'Duration Minutes', 'Max Entries Per Team', 'Criteria'
    ]);
    expect(getRowValues(workbook, 'Participants', 1, 11)).toEqual([
      'Name', 'Team Code', 'Team Name', 'Category Code', 'Category Name', 'Class / Grade',
      'DOB (YYYY-MM-DD)', 'Place', 'Phone', 'Email', 'Remarks'
    ]);
  });

  it('maps current records and relationship codes into the import-template columns', () => {
    const workbook = FestivalSetupExportService.generateWorkbook({
      categories, teams, competitions, participants
    });

    const categoryRow = workbook.getWorksheet('Categories')!.getRow(2);
    expect(getRowValues(workbook, 'Categories', 2, 7)).toEqual([
      'CAT-JR', 'Junior', '11-14 yrs', 'Class 5-7', 'Upper Primary Students',
      'OPEN_TO_ALL', 'ACTIVE'
    ]);

    const teamRow = workbook.getWorksheet('Teams')!.getRow(2);
    expect(getRowValues(workbook, 'Teams', 2, 5)).toEqual([
      'ABH', 'Abhinaya House', '#2563EB', 'North Wing', 'ACTIVE'
    ]);

    const competitionRow = workbook.getWorksheet('Competitions')!.getRow(2);
    expect(getRowValues(workbook, 'Competitions', 2, 10)).toEqual([
      'CMP-01', 'Group Song', 'CAT-JR', 'Junior', 'GROUP', 'STAGE', 5, 90, 1,
      'Melody & Rhythm:40; Harmony:35'
    ]);

    const participantRow = workbook.getWorksheet('Participants')!.getRow(2);
    expect(getRowValues(workbook, 'Participants', 2, 11)).toEqual([
      'Amina Fathima', 'ABH', 'Abhinaya House', 'CAT-JR', 'Junior', 'Class 6',
      '2014-05-12', 'Kozhikode', '9876543210', 'amina@example.com', 'Transport required'
    ]);
  });

  it('keeps blank data sheets at header-only and includes the template instructions', () => {
    const workbook = FestivalSetupExportService.generateWorkbook({
      categories: [], teams: [], competitions: [], participants: []
    });

    expect(workbook.getWorksheet('Categories')?.rowCount).toBe(1);
    expect(workbook.getWorksheet('Teams')?.rowCount).toBe(1);
    expect(workbook.getWorksheet('Competitions')?.rowCount).toBe(1);
    expect(workbook.getWorksheet('Participants')?.rowCount).toBe(1);
    expect(workbook.getWorksheet('Instructions')?.getRow(2).getCell(1).value).toBe('General');
  });

  it('produces a valid XLSX workbook that can be loaded back', async () => {
    const workbook = FestivalSetupExportService.generateWorkbook({
      categories, teams, competitions, participants
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const readBack = new ExcelJS.Workbook();
    await readBack.xlsx.load(buffer);

    expect(readBack.worksheets.map(sheet => sheet.name)).toEqual([
      'Categories', 'Teams', 'Competitions', 'Participants', 'Instructions'
    ]);
    expect(readBack.getWorksheet('Participants')?.getRow(2).getCell(1).value).toBe('Amina Fathima');
  });
});
