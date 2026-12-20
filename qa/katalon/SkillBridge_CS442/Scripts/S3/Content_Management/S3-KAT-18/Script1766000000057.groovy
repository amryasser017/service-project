import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-18 - Challenge of 19 characters
// Technique: BVA min-1 (19) | Data: 'C' x 19
// Expected: Alert 'Describe the challenge (20+ characters)'
try {
	SB.openExperienceForm()
	SB.fillExperience(['#challenge': 'C' * 19])
	SB.clickText('button', 'Publish experience')
	SB.expectText(SB.ERROR, 'Describe the challenge (20+ characters)')
} finally {
	SB.close()
}
