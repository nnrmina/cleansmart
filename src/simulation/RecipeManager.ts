import { ProcessConfig, ProcessRecipe, RecipeValidationResult } from '../types/simulation';

export const RECIPE_LIMITS = {
  washDuration: { min: 2, max: 60, unit: 's' },
  rinseDuration: { min: 2, max: 60, unit: 's' },
  dryDuration: { min: 2, max: 60, unit: 's' },
  washTargetTemp: { min: 25, max: 70, unit: '°C' },
  rinseTargetTemp: { min: 15, max: 45, unit: '°C' },
  dryTargetTemp: { min: 35, max: 85, unit: '°C' }, // Strictly below 90°C thermal safety cutoff
  conveyorSpeed: { min: 0.4, max: 4.0, unit: 'm/s' },
  targetPartCount: { min: 1, max: 10, unit: 'ədəd' },
} as const;

export const BUILT_IN_RECIPES: ProcessRecipe[] = [
  {
    id: 'recipe-standard-steel',
    name: 'Standart Polad',
    description: 'Ümumi təyinatlı CNC metal detallar üçün standart 24 saniyəlik rejim.',
    washDuration: 10,
    washTargetTemp: 40,
    rinseDuration: 6,
    rinseTargetTemp: 25,
    dryDuration: 8,
    dryTargetTemp: 60,
    conveyorSpeed: 1.5,
    isBuiltIn: true,
  },
  {
    id: 'recipe-heavy-degrease',
    name: 'Ağır Yağ Təmizləmə',
    description: 'Çox yağlı dişli çarxlar və mühərrik hissələri üçün yüksək istilikli proqram.',
    washDuration: 16,
    washTargetTemp: 58,
    rinseDuration: 8,
    rinseTargetTemp: 30,
    dryDuration: 12,
    dryTargetTemp: 72,
    conveyorSpeed: 1.2,
    isBuiltIn: true,
  },
  {
    id: 'recipe-delicate-alloy',
    name: 'Həssas Alüminium',
    description: 'İstiliyə həssas alüminium korpuslar üçün yumşaq temperatur rejimi.',
    washDuration: 8,
    washTargetTemp: 35,
    rinseDuration: 7,
    rinseTargetTemp: 22,
    dryDuration: 10,
    dryTargetTemp: 50,
    conveyorSpeed: 1.4,
    isBuiltIn: true,
  },
  {
    id: 'recipe-fast-demo',
    name: 'Sürətli Sınaq (Demo)',
    description: 'Qısa müddətli laboratoriya testi və təqdimat nümayişi üçün sürətli proqram.',
    washDuration: 4,
    washTargetTemp: 42,
    rinseDuration: 3,
    rinseTargetTemp: 24,
    dryDuration: 4,
    dryTargetTemp: 58,
    conveyorSpeed: 2.2,
    isBuiltIn: true,
  },
];

function checkFiniteRange(
  value: number,
  min: number,
  max: number,
  label: string,
  unit: string,
  errors: string[]
): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${label} düzgün ədəd olmalıdır.`);
    return;
  }
  if (value < min || value > max) {
    errors.push(`${label} ${min}–${max} ${unit} aralığında olmalıdır (daxil edilən: ${value} ${unit}).`);
  }
}

export function validateRecipe(recipe: Omit<ProcessRecipe, 'id'> & { id?: string }): RecipeValidationResult {
  const errors: string[] = [];

  if (!recipe.name || recipe.name.trim().length < 2) {
    errors.push('Resept adı ən azı 2 simvol olmalıdır.');
  } else if (recipe.name.trim().length > 60) {
    errors.push('Resept adı 60 simvoldan uzun ola bilməz.');
  }

  checkFiniteRange(
    recipe.washDuration,
    RECIPE_LIMITS.washDuration.min,
    RECIPE_LIMITS.washDuration.max,
    'Yuma müddəti',
    RECIPE_LIMITS.washDuration.unit,
    errors
  );
  checkFiniteRange(
    recipe.rinseDuration,
    RECIPE_LIMITS.rinseDuration.min,
    RECIPE_LIMITS.rinseDuration.max,
    'Yaxalama müddəti',
    RECIPE_LIMITS.rinseDuration.unit,
    errors
  );
  checkFiniteRange(
    recipe.dryDuration,
    RECIPE_LIMITS.dryDuration.min,
    RECIPE_LIMITS.dryDuration.max,
    'Qurutma müddəti',
    RECIPE_LIMITS.dryDuration.unit,
    errors
  );
  checkFiniteRange(
    recipe.washTargetTemp,
    RECIPE_LIMITS.washTargetTemp.min,
    RECIPE_LIMITS.washTargetTemp.max,
    'Yuma temperaturu',
    RECIPE_LIMITS.washTargetTemp.unit,
    errors
  );
  checkFiniteRange(
    recipe.rinseTargetTemp,
    RECIPE_LIMITS.rinseTargetTemp.min,
    RECIPE_LIMITS.rinseTargetTemp.max,
    'Yaxalama temperaturu',
    RECIPE_LIMITS.rinseTargetTemp.unit,
    errors
  );
  checkFiniteRange(
    recipe.dryTargetTemp,
    RECIPE_LIMITS.dryTargetTemp.min,
    RECIPE_LIMITS.dryTargetTemp.max,
    'Qurutma temperaturu (təhlükəsizlik həddi <90°C)',
    RECIPE_LIMITS.dryTargetTemp.unit,
    errors
  );
  checkFiniteRange(
    recipe.conveyorSpeed,
    RECIPE_LIMITS.conveyorSpeed.min,
    RECIPE_LIMITS.conveyorSpeed.max,
    'Konveyer sürəti',
    RECIPE_LIMITS.conveyorSpeed.unit,
    errors
  );

  // Cross-parameter industrial thermal safety check
  if (
    Number.isFinite(recipe.rinseTargetTemp) &&
    Number.isFinite(recipe.washTargetTemp) &&
    recipe.rinseTargetTemp > recipe.washTargetTemp + 5
  ) {
    errors.push('Yaxalama temperaturu yuma temperaturundan 5°C-dən çox yüksək ola bilməz.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateConfigPatch(
  patch: Partial<ProcessConfig>,
  current: ProcessConfig
): RecipeValidationResult {
  const errors: string[] = [];

  if (patch.washDuration !== undefined) {
    checkFiniteRange(
      patch.washDuration,
      RECIPE_LIMITS.washDuration.min,
      RECIPE_LIMITS.washDuration.max,
      'Yuma müddəti',
      's',
      errors
    );
  }
  if (patch.rinseDuration !== undefined) {
    checkFiniteRange(
      patch.rinseDuration,
      RECIPE_LIMITS.rinseDuration.min,
      RECIPE_LIMITS.rinseDuration.max,
      'Yaxalama müddəti',
      's',
      errors
    );
  }
  if (patch.dryDuration !== undefined) {
    checkFiniteRange(
      patch.dryDuration,
      RECIPE_LIMITS.dryDuration.min,
      RECIPE_LIMITS.dryDuration.max,
      'Qurutma müddəti',
      's',
      errors
    );
  }
  if (patch.washTargetTemp !== undefined) {
    checkFiniteRange(
      patch.washTargetTemp,
      RECIPE_LIMITS.washTargetTemp.min,
      RECIPE_LIMITS.washTargetTemp.max,
      'Yuma temperaturu',
      '°C',
      errors
    );
  }
  if (patch.rinseTargetTemp !== undefined) {
    checkFiniteRange(
      patch.rinseTargetTemp,
      RECIPE_LIMITS.rinseTargetTemp.min,
      RECIPE_LIMITS.rinseTargetTemp.max,
      'Yaxalama temperaturu',
      '°C',
      errors
    );
  }
  if (patch.dryTargetTemp !== undefined) {
    checkFiniteRange(
      patch.dryTargetTemp,
      RECIPE_LIMITS.dryTargetTemp.min,
      RECIPE_LIMITS.dryTargetTemp.max,
      'Qurutma temperaturu',
      '°C',
      errors
    );
  }
  if (patch.conveyorSpeed !== undefined) {
    checkFiniteRange(
      patch.conveyorSpeed,
      RECIPE_LIMITS.conveyorSpeed.min,
      RECIPE_LIMITS.conveyorSpeed.max,
      'Konveyer sürəti',
      'm/s',
      errors
    );
  }
  if (patch.targetPartCount !== undefined) {
    checkFiniteRange(
      patch.targetPartCount,
      RECIPE_LIMITS.targetPartCount.min,
      RECIPE_LIMITS.targetPartCount.max,
      'Partiya detal sayı',
      'ədəd',
      errors
    );
  }

  const nextWashTemp = patch.washTargetTemp ?? current.washTargetTemp;
  const nextRinseTemp = patch.rinseTargetTemp ?? current.rinseTargetTemp;
  if (Number.isFinite(nextRinseTemp) && Number.isFinite(nextWashTemp) && nextRinseTemp > nextWashTemp + 5) {
    errors.push('Yaxalama temperaturu yuma temperaturundan 5°C-dən çox yüksək ola bilməz.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
