import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-19 - Approach of 19 characters
// Technique: BVA min-1 (19) | Data: 'A' x 19
// Expected: Alert 'Explain what you did (20+ characters)'
try {
	SB.openExperienceForm()
	SB.fillExperience(['#approach': 'A' * 19])
	SB.clickText('button', 'Publish experience')
	SB.expectText(SB.ERROR, 'Explain what you did (20+ characters)')
} finally {
	SB.close()
}
