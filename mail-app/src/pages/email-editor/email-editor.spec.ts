import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmailEditorPage } from './email-editor';

describe('EmailEditorPage', () => {
  let component: EmailEditorPage;
  let fixture: ComponentFixture<EmailEditorPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmailEditorPage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailEditorPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
