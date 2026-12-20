import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-15 - Remove an attachment before publishing
// Technique: EP valid | Data: attach diagram.png then 'Remove diagram.png'
// Expected: Row disappears
try {
	SB.openExperienceForm()
	SB.attach('diagram.png')
	SB.click('button[aria-label="Remove diagram.png"]')
	SB.expectGone('button[aria-label="Remove diagram.png"]')
} finally {
	SB.close()
}
