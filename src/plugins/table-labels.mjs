// Copies each column heading onto the cells under it (data-label), so a table
// in a case study or article can stack into labelled rows on phones.
const walk = (node, visit) => {
  visit(node);
  node.children?.forEach((child) => walk(child, visit));
};
const textOf = (node) => (node.type === 'text' ? node.value : (node.children || []).map(textOf).join(''));

export default function tableLabels() {
  return (tree) =>
    walk(tree, (table) => {
      if (table.tagName !== 'table') return;
      const heads = [];
      walk(table, (n) => n.tagName === 'th' && heads.push(textOf(n).trim()));
      walk(table, (row) => {
        if (row.tagName !== 'tr') return;
        row.children
          .filter((c) => c.tagName === 'td')
          .forEach((cell, i) => (cell.properties.dataLabel = heads[i]));
      });
    });
}
