// Presentation choices only. Never use these values as observations.
export const schematic = {
  height: 15,
  baseDepth: 22,
  canalWidth: 9,
  roadWidths: {
    footway: 3, service: 7, residential: 9, unclassified: 8, secondary: 10,
  } as Record<string, number>,
}

export const colors = {
  campus: '#c8dfca', base: '#8eafa7', grass: '#86be96',
  lake: '#54b9d3', canal: '#69bfd2', road: '#fffcf4', curb: '#afc9bc',
  stadium: '#f4dbbc', track: '#e48f73', pitch: '#eab592', soccer: '#7fbd8e',
  verified: '#fff9ea', estimated: '#e7eef5', unknown: '#d8e3ea',
}
