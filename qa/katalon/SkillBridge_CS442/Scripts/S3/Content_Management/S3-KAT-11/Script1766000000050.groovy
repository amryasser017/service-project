import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-11 - Publish as 'Case study'
// Technique: EP valid (kind) | Data: kind=case_study + valid fields
// Expected: Toast 'Your experience is published'
try {
	SB.openExperienceForm()
	SB.clickText('button', 'Case study')
	SB.fillExperience([:])
	SB.clickText('button', 'Publish experience')
	SB.expectToast('success', 'Your experience is published')
} finally {
	SB.close()
}
