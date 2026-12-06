import ExcelJS from 'exceljs';
import type { Category, Competition, Participant, Team } from '@/types/fest';

export interface FestivalSetupExportData {
  categories: Category[];
  teams: Team[];
  competitions: Competition[];
  participants: Participant[];
}

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const TEMPLATE_INSTRUCTIONS: Array<[string, string]> = [
  ['General', 'Import processes sheets in order: Categories -> Teams -> Competitions -> Participants. Existing duplicates are automatically skipped.'],
  ['Categories', 'Code & Name are required. Participant Eligibility must be CATEGORY_ONLY or OPEN_TO_ALL (defaults to CATEGORY_ONLY).'],
  ['Teams', 'Name is required. Code is auto-generated from Name if left blank. Teams are created in AWAITING_MANAGER status (assign managers later in Admin).'],
  ['Competitions', 'Name and Category Code (or Category Name) are required. Code auto-generates CMP-XX if blank. Type: SOLO/GROUP. Performance Mode: STAGE/OFF_STAGE. Criteria format: "Clarity:40; Expression:30; Timing:30".'],
  ['Participants', 'Name, Team Code (or Team Name), and Category Code (or Category Name) are required. Fresh Bib numbers (#1001+) are assigned automatically. DOB should be YYYY-MM-DD.']
];

const safeText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  return String(value);
};

const normalizeDateOnly = (value: string | undefined): string => {
  if (!value) return '';
  const trimmed = value.trim();
  const isoDate = trimmed.match(/^\d{4}-\d{2}-\d{2}/);
  return isoDate ? isoDate[0] : trimmed;
};

const styleWorksheet = (worksheet: ExcelJS.Worksheet, columnCount: number): void => {
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, worksheet.rowCount), column: columnCount }
  };

  const header = worksheet.getRow(1);
  header.height = 24;
  header.eachCell({ includeEmpty: true }, cell => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF25265E' }
    };
    cell.font = {
      name: 'Arial',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' }
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'left',
      wrapText: true
    };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFB8C2D8' } }
    };
  });

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    row.height = 19;
    row.eachCell({ includeEmpty: true }, cell => {
      cell.font = { name: 'Arial', size: 10, color: { argb: 'FF1F2937' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
      cell.border = {
        bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } }
      };
      if (rowNumber % 2 === 0) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF7F8FC' }
        };
      }
    });
  }
};

const addDataSheet = <T extends Record<string, unknown>>(
  workbook: ExcelJS.Workbook,
  name: string,
  columns: Array<{ header: string; key: string; width: number }>,
  rows: T[]
): void => {
  const worksheet = workbook.addWorksheet(name);
  worksheet.columns = columns;
  worksheet.addRows(rows);
  styleWorksheet(worksheet, columns.length);
};

export class FestivalSetupExportService {
  static generateWorkbook(data: FestivalSetupExportData): ExcelJS.Workbook {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Festival Management Platform';
    workbook.lastModifiedBy = 'Festival Management Platform';
    workbook.subject = 'Festival setup data export';
    workbook.title = 'Festival Setup Data';
    workbook.created = new Date();
    workbook.modified = new Date();

    const categoryById = new Map(data.categories.map(category => [category.id, category]));
    const teamById = new Map(data.teams.map(team => [team.id, team]));

    addDataSheet(
      workbook,
      'Categories',
      [
        { header: 'Code', key: 'code', width: 16 },
        { header: 'Name', key: 'name', width: 26 },
        { header: 'Age Range', key: 'ageRange', width: 18 },
        { header: 'Class Range', key: 'classRange', width: 18 },
        { header: 'Eligibility', key: 'eligibility', width: 32 },
        { header: 'Participant Eligibility', key: 'participantEligibility', width: 24 },
        { header: 'Status', key: 'status', width: 14 }
      ],
      data.categories.map(category => ({
        code: safeText(category.code),
        name: safeText(category.name),
        ageRange: safeText(category.ageRange),
        classRange: safeText(category.classRange),
        eligibility: safeText(category.eligibility),
        participantEligibility: category.participantEligibility || 'CATEGORY_ONLY',
        status: safeText(category.status || 'ACTIVE')
      }))
    );

    addDataSheet(
      workbook,
      'Teams',
      [
        { header: 'Code', key: 'code', width: 16 },
        { header: 'Name', key: 'name', width: 28 },
        { header: 'Color', key: 'color', width: 16 },
        { header: 'Zone', key: 'zone', width: 24 },
        { header: 'Status', key: 'status', width: 16 }
      ],
      data.teams.map(team => ({
        code: safeText(team.code),
        name: safeText(team.name),
        color: safeText(team.color),
        zone: safeText(team.zone),
        status: safeText(team.status || 'ACTIVE')
      }))
    );

    addDataSheet(
      workbook,
      'Competitions',
      [
        { header: 'Code', key: 'code', width: 16 },
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Category Code', key: 'categoryCode', width: 18 },
        { header: 'Category Name', key: 'categoryName', width: 22 },
        { header: 'Type', key: 'type', width: 12 },
        { header: 'Performance Mode', key: 'performanceMode', width: 20 },
        { header: 'Group Size', key: 'groupSize', width: 13 },
        { header: 'Duration Minutes', key: 'durationMinutes', width: 18 },
        { header: 'Max Entries Per Team', key: 'maxEntriesPerTeam', width: 22 },
        { header: 'Criteria', key: 'criteria', width: 64 }
      ],
      data.competitions.map(competition => {
        const linkedCategory = categoryById.get(competition.categoryId) ||
          data.categories.find(category =>
            category.name.trim().toLowerCase() === competition.categoryName.trim().toLowerCase()
          );
        return {
          code: safeText(competition.code),
          name: safeText(competition.name),
          categoryCode: safeText(linkedCategory?.code),
          categoryName: safeText(competition.categoryName || linkedCategory?.name),
          type: safeText(competition.type),
          performanceMode: safeText(competition.performanceMode),
          groupSize: competition.groupSize ?? (competition.type === 'SOLO' ? 1 : ''),
          durationMinutes: competition.durationMinutes ?? '',
          maxEntriesPerTeam: competition.maxEntriesPerTeam ?? '',
          criteria: (competition.criteria || [])
            .map(criterion => `${safeText(criterion.name)}:${safeText(criterion.maxMarks)}`)
            .join('; ')
        };
      })
    );

    addDataSheet(
      workbook,
      'Participants',
      [
        { header: 'Name', key: 'name', width: 28 },
        { header: 'Team Code', key: 'teamCode', width: 16 },
        { header: 'Team Name', key: 'teamName', width: 26 },
        { header: 'Category Code', key: 'categoryCode', width: 18 },
        { header: 'Category Name', key: 'categoryName', width: 22 },
        { header: 'Class / Grade', key: 'classGrade', width: 18 },
        { header: 'DOB (YYYY-MM-DD)', key: 'dob', width: 20 },
        { header: 'Place', key: 'place', width: 22 },
        { header: 'Phone', key: 'phone', width: 18 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Remarks', key: 'remarks', width: 32 }
      ],
      data.participants.map(participant => {
        const linkedTeam = teamById.get(participant.teamId);
        const linkedCategory = categoryById.get(participant.categoryId);
        return {
          name: safeText(participant.name),
          teamCode: safeText(linkedTeam?.code || participant.teamCode),
          teamName: safeText(linkedTeam?.name || participant.teamName),
          categoryCode: safeText(linkedCategory?.code),
          categoryName: safeText(linkedCategory?.name || participant.categoryName),
          classGrade: safeText(participant.classGrade),
          dob: normalizeDateOnly(participant.dob),
          place: safeText(participant.place),
          phone: safeText(participant.phone),
          email: safeText(participant.email),
          remarks: safeText(participant.remarks ?? participant.participantRemarks)
        };
      })
    );

    const instructions = workbook.addWorksheet('Instructions');
    instructions.columns = [
      { header: 'Sheet', key: 'sheet', width: 20 },
      { header: 'Rule / Format Notes', key: 'notes', width: 116 }
    ];
    instructions.addRows(TEMPLATE_INSTRUCTIONS.map(([sheet, notes]) => ({ sheet, notes })));
    instructions.getColumn(2).alignment = { vertical: 'top', wrapText: true };
    instructions.getRow(1).height = 24;
    for (let rowNumber = 2; rowNumber <= instructions.rowCount; rowNumber += 1) {
      instructions.getRow(rowNumber).height = 34;
    }
    styleWorksheet(instructions, 2);

    return workbook;
  }

  static async downloadXLSX(data: FestivalSetupExportData, festivalName: string): Promise<string> {
    if (typeof window === 'undefined') {
      throw new Error('Excel export is only available in a browser session.');
    }

    const workbook = this.generateWorkbook(data);
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: XLSX_MIME_TYPE });
    const safeFestivalName = (festivalName || 'Festival')
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Festival';
    const filename = `${safeFestivalName}_Setup_Data_Export.xlsx`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return filename;
  }
}
