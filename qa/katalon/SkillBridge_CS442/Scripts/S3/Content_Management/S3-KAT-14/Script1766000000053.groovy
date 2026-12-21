import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-14 - Attach a PDF document
// Technique: EP valid (file type) | Data: fixtures/checklist.pdf
// Expected: Attachment row 'checklist.pdf' shown as kind 'Document'
try {
	SB.openExperienceForm()
	SB.attach('checklist.pdf')
	SB.expectText('form', 'checklist.pdf')
	SB.expectText('form', 'Document')
} finally {
	SB.close()
}
