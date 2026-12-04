import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmailRow } from './email-row';

describe('EmailRow', () => {
  let component: EmailRow;
  let fixture: ComponentFixture<EmailRow>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmailRow],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailRow);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('email', {
      id: '1', from: 'maria.schmidt@mni.thm.de', subject: 'Test', status: 'draft', source: 'intern',
      createdAt: '2026-12-01T10:00:00+01:00', updatedAt: '2026-12-01T10:00:00+01:00', sentAt: null,
      attachmentCount: 0,
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
