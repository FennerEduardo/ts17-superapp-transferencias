import { Component, OnInit, inject, signal } from '@angular/core';
import { COMMANDS, COMMAND_FIELDS, FIELDS, type CommandName } from './api/transfer-client';
import { TransferStore } from './state/transfer.store';

@Component({
  selector: 'app-transfer-panel',
  standalone: true,
  template: `
    <section aria-label="SuperApp transfers between accounts">
      <h1>SuperApp transfers between accounts</h1>
      <label>
        Aggregate id
        <input data-test="aggregate-id" [value]="aggregateId()" (input)="aggregateId.set($any($event.target).value)" />
      </label>
      <button type="button" data-test="new-id" (click)="newId()">New</button>
      @for (field of inputs; track field.name) {
        <label>
          {{ field.name }}@if (field.rules.includes('required')) {<span> *</span>}
          <input [attr.data-test]="'field-' + field.name" [value]="form()[field.name] ?? ''" (input)="setField(field.name, $any($event.target).value)" />
        </label>
      }
      @for (command of commands; track command) {
        <button [attr.data-test]="command" [disabled]="!aggregateId() || store.loading()" (click)="run(command)">{{ command }}</button>
      }
      @if (store.error()) {
        <p role="alert">{{ store.error() }}</p>
      }
      <table aria-label="items">
        <thead><tr><th>id</th>@for (c of columns; track c) {<th>{{ c }}</th>}</tr></thead>
        <tbody>
          @for (item of store.items(); track item.id) {
            <tr [attr.data-test]="'item-' + item.id" (click)="select(item.id)"><td>{{ item.id }}</td>@for (c of columns; track c) {<td>{{ item[c] }}</td>}</tr>
          }
        </tbody>
      </table>
      <ul aria-label="events">
        @for (e of store.events(); track e.aggregateId + '-' + e.version) {
          <li>{{ e.type }} v{{ e.version }}</li>
        }
      </ul>
    </section>
  `
})
export class TransferPanelComponent implements OnInit {
  readonly store = inject(TransferStore);
  readonly commands = COMMANDS;
  /** The columns of the table: the first fields the commands write. */
  readonly columns = FIELDS.slice(0, 6);
  /** Every field a command takes, once: the inputs of the form. */
  readonly inputs = [...new Map(Object.values(COMMAND_FIELDS).flat().map(f => [f.name, f])).values()];
  readonly aggregateId = signal('');
  readonly form = signal<Record<string, string>>({});

  ngOnInit(): void {
    void this.store.load();
  }

  setField(name: string, value: string): void {
    this.form.update(f => ({ ...f, [name]: value }));
  }

  /** A new aggregate: a fresh id, empty fields. */
  newId(): void {
    this.aggregateId.set(globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
    this.form.set({});
  }

  select(id: string): void {
    const item = this.store.items().find(i => i.id === id);
    this.aggregateId.set(id);
    this.form.set(Object.fromEntries(FIELDS.filter(n => item?.[n] !== undefined).map(n => [n, String(item?.[n])])));
  }

  /** The command's own fields that were filled in, as its payload. */
  async run(command: CommandName): Promise<void> {
    const form = this.form();
    const payload = Object.fromEntries(COMMAND_FIELDS[command].filter(f => form[f.name] !== undefined && form[f.name] !== '').map(f => [f.name, form[f.name]]));
    await this.store.execute(this.aggregateId(), command, payload);
    if (!this.store.error()) await this.store.load();
  }
}
